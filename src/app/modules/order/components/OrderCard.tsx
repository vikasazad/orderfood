"use client";

import { useEffect, useState, useTransition } from "react";
import {
  Minus,
  Plus,
  ChevronLeft,
  HandPlatter,
  Pencil,
  Trash2,
  Dot,
  ChevronRight,
  Info,
  IndianRupee,
  CircleHelp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DrawerFooter,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/lib/store";
import {
  addData,
  clearCart,
  clearSpecific,
  decrement,
  increment,
  setFinalOrder,
} from "@/lib/features/addToOrderSlice";
import { useRouter } from "next/navigation";
import Script from "next/script";
import {
  addKitchenOrder,
  calculateTax,
  calculateTotal,
  findCoupon,
  getOnlineStaffFromFirestore,
  removeTableByNumber,
  sendHotelOrder,
  sendOrder,
  sendStaffAssignmentRequest,
  sendWhatsAppMessage,
  updateOrdersForAttendant,
} from "../utils/orderApi";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { authPhoneOtp, resendOtp, verifyOtp } from "@/lib/auth/handleOtp";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp"; // Custom hook for countdown timer
import { Icons } from "@/components/ui/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
const useCountdown = (initialCount: number) => {
  const [count, setCount] = useState(0);

  const startCountdown = () => setCount(initialCount);
  const stopCountdown = () => setCount(0);

  useEffect(() => {
    if (count > 0) {
      const timer = setTimeout(() => setCount(count - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [count]);

  return [count, startCountdown, stopCountdown] as const;
};

export default function OrderCard() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user } = useSelector((state: RootState) => state.addToOrderData);
  console.log("user", user);
  const ordereditems = useSelector(
    (state: RootState) => state.addToOrderData.addToOrderData
  );
  // console.log("ordereditems", ordereditems);
  const token = useSelector((state: RootState) => state.addToOrderData.token);

  const [selectedPortion, setSelectedPortion] = useState("");
  const [activeItem, setActiveItem] = useState<any | null>(null);
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [tempSpecialRequirements, setTempSpecialRequirements] = useState("");
  const [isSpecialRequestsOpen, setIsSpecialRequestsOpen] = useState(false);
  const [finalPrice, setfinalPrice] = useState(0);
  const [loadScript, setLoadScript] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [coupon, setCoupon] = useState<{
    code: string;
    discount: string;
    type: string;
    amount?: number;
  } | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [isCouponDrawerOpen, setIsCouponDrawerOpen] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [isPaymentDetailsOpen, setIsPaymentDetailsOpen] = useState(false);
  const [fNumber, setFNumber] = useState("");
  const [verificationId, setVerificationId] = useState<string>("");
  const [isCouponLoading, setIsCouponLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFinalLoading, setIsFinalLoading] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [stage, setStage] = useState<"phone" | "otp">("phone");
  const [count, startCountdown, stopCountdown] = useCountdown(30);
  const [phoneDrawerOpen, setPhoneDrawerOpen] = useState(false);

  const handleCouponApply = async () => {
    setIsCouponLoading(true);
    if (couponInput.trim()) {
      // Mock coupon validation - in real app, this would be an API call
      const couponCode = couponInput.trim().toUpperCase();
      const couponResult = await findCoupon(couponCode);
      // console.log("couponResult", couponResult);
      if (couponResult) {
        setCoupon(couponResult);
        const total = ordereditems.reduce((total: any, item: any) => {
          const price = item.item.price[item.selectedType];
          return total + price * item.count;
        }, 0);
        // console.log("total", total);
        if (couponResult.type === "percentage") {
          setDiscount(
            Math.round(total * (couponResult.discount.replace("%", "") / 100))
          );
        } else {
          setDiscount(Number(couponResult.discount));
        }
        setCouponInput("");
      } else {
        toast.error("Invalid coupon code");
      }
    }
    setIsCouponDrawerOpen(false);
    setIsCouponLoading(false);
  };
  // console.log("discount", discount);
  useEffect(() => {
    // setIsFinalLoading(false);
    const total =
      Math.round(
        ordereditems.reduce((total, item) => {
          const price = item.item.price[item.selectedType];
          return total + price * item.count;
        }, 0)
      ) - discount;
    // console.log("total", total);
    const tax =
      Number(
        calculateTax(
          total,
          total,
          user?.tag === "hotel" ? "dining" : "restaurant",
          user?.tax
        ).gstAmount
      ) || 0;
    // console.log(tax);

    setfinalPrice(total + tax);
  }, [ordereditems, user, coupon]);

  const removeAfterZero = (item: any, id: any) => {
    if (ordereditems.length === 1) {
      if (ordereditems[0].count <= 1) {
        router.back();
        dispatch(clearCart());
      }
    }
    // console.log("dfhdfhdfgh", id.count);
    if (item.count <= 1) {
      dispatch(clearSpecific(id));
    }
  };
  const handlePortionSelect = (item: any) => {
    if (item.selectedType !== "Single") {
      setActiveItem(item);
    } else {
      dispatch(increment({ id: item.item.id }));
    }
  };

  const addItemWithPortion = (item: any) => {
    // console.log("item", item);
    if (activeItem && selectedPortion) {
      dispatch(
        addData({
          data: item.item,
          selectedType: selectedPortion,
        })
      );
      setActiveItem(null);
      setSelectedPortion("");
    }
  };

  const handleSpecialRequestsOpen = () => {
    // console.log("specialRequirements");
    setTempSpecialRequirements(specialRequirements);
    setIsSpecialRequestsOpen(true);
  };

  const handleSpecialRequestsAdd = () => {
    setSpecialRequirements(tempSpecialRequirements);
    setIsSpecialRequestsOpen(false);
  };

  const handleSpecialRequestsClear = () => {
    setTempSpecialRequirements("");
    setSpecialRequirements("");
    setIsSpecialRequestsOpen(false);
  };
  function generateOrderId(
    restaurantCode: string,
    tableNo: string,
    tag: string
  ) {
    const randomNumber = Math.floor(1000 + Math.random() * 9000);
    const orderId = `${restaurantCode}:${
      tag === "hotel" ? "R" : "T"
    }-${tableNo}:${randomNumber}`;
    return orderId;
  }
  const createOrderData = (data: any) => {
    // console.log("kjjkjjhjhjhjhjh", data);
    const object = {
      id: data.item.id,
      name: data.item.name,
      quantity: data.selectedType,
      price: data.item.price[data.selectedType],
      count: data.count,
    };
    return object;
  };

  const handlePlaceOrder = async () => {
    console.log("clicked");
    setIsFinalLoading(true);
    if (user?.phone && stage === "phone") {
      const res = await handlePhoneSubmit(user?.phone);
      if (res) {
        setPhoneDrawerOpen(true);
      }
    } else {
      setPhoneDrawerOpen(true);
    }
    // setPhoneDrawerOpen(true);
    // setStage("otp");
    // setLoadScript(true);
    // createOrder();
    // router.push("/Detail");
  };
  const createOrder = async () => {
    const res = await fetch("/api/createOrder", {
      method: "POST",
      body: JSON.stringify({ amount: finalPrice * 100 }),
    });
    const data = await res.json();

    // console.log("asdfasd", process.env.RAZORPAY_API_KEY);
    // console.log("asdfasd", process.env.NEXT_PUBLIC_RAZORPAY_API_KEY);

    const paymentData = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_API_KEY,
      order_id: data.id,
      name: "Rosier",
      description: "Thank you",
      image: "",
      prefill: {
        name: user?.phone,
        contact: localStorage.getItem("phone") || "",
      },
      notes: {
        address: "Razorpay Corporate Office",
      },
      theme: {
        color: "#121212",
      },
      handler: async function (response: any) {
        const res = await fetch("/api/verifyOrder", {
          method: "POST",
          body: JSON.stringify({
            orderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          }),
        });
        const data = await res.json();

        if (data.isOk) {
          startTransition(async () => {
            const orderId = generateOrderId(
              "RES",
              user?.tableNo,
              user?.tag || ""
            );
            const gst = calculateTax(
              calculateTotal(ordereditems) - (discount || 0),
              calculateTotal(ordereditems) - (discount || 0),
              user?.tag === "hotel" ? "dining" : "restaurant",
              user?.tax
            );
            const orderData: any = {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              orderId: orderId,
              orderSuccess: true,
              orderedItem: [],
              orderAmount: finalPrice,
              subtotal: calculateTotal(ordereditems) - (discount || 0),
              gstPercentage: gst.gstPercentage || "",
              gstAmount: gst.gstAmount,
              cgstAmount: gst.cgstAmount,
              cgstPercentage: gst.cgstPercentage,
              sgstAmount: gst.sgstAmount,
              sgstPercentage: gst.sgstPercentage,
              contactNo: localStorage.getItem("phone") || "",
              name: "",
              email: "",
              problemFood: "",
              problemService: "",
              timeOfOrder: new Date().toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              }),
              timeOfService: "",
              tableNo: user?.tableNo,
              estimatedDeliveryTime: "",
              deliveryAddress: "",
              specialrequirements: specialRequirements,
              discountCode: coupon?.code || "",
              discountAmount: discount || 0,
              discountType: coupon?.type,
              discountDiscount: coupon?.discount || 0,
              capicity: user?.capacity || "2",
            };
            console.log("orderData", orderData);

            ordereditems.map((er: any) => {
              return orderData.orderedItem.push(createOrderData(er));
            });

            dispatch(setFinalOrder(orderData));
            const attendant: any = await getOnlineStaffFromFirestore(
              user?.email
            );

            if (user?.tag === "hotel") {
              await sendHotelOrder(orderData, attendant, user?.tableNo);
            } else {
              await sendOrder(orderData, token, attendant);
            }
            await addKitchenOrder(
              user?.email,
              orderId,
              user?.name || "Guest",
              ordereditems.map((er: any) => {
                return createOrderData(er);
              }),
              finalPrice,
              attendant?.name,
              attendant?.contact
            );
            if (localStorage.getItem("phone")) {
              console.log("user?.phone", localStorage.getItem("phone"));
              await sendWhatsAppMessage(localStorage.getItem("phone") || "", [
                orderId,
                `T-${user?.tableNo}`,
                "Wah Bhai Wah",
              ]);
            }

            await sendStaffAssignmentRequest(
              attendant?.name,
              attendant?.contact,
              orderId,
              user?.name || "Guest",
              user?.tableNo,
              "table"
            );

            await updateOrdersForAttendant(attendant?.name, orderId);
            if (user?.tag === "restaurant") {
              await removeTableByNumber(user?.email, user?.tableNo);
            }

            // await sendNotification(
            //   token,
            //   "New Order Received",
            //   "Hi [Waiter Name], a new order has been placed at Table [Table Number]. Please review the details and ensure prompt service. Thank you!"
            // );
            setIsFinalLoading(false);
            router.push("/orderConfirmation");
          });
        } else {
          // const orderId = generateOrderId(
          //   "RES",
          //   user?.tableNo,
          //   user?.tag || ""
          // );
          // console.log("New Order ID:", orderId);
          // console.log("first", ordereditems);
          // const gst = calculateTax(
          //   calculateTotal(ordereditems) - (discount || 0),
          //   calculateTotal(ordereditems) - (discount || 0),
          //   user?.tag === "hotel" ? "dining" : "restaurant",
          //   user?.tax
          // );
          // const orderData: any = {
          //   razorpayOrderId: response.razorpay_order_id,
          //   razorpayPaymentId: response.razorpay_payment_id,
          //   orderId: orderId,
          //   orderSuccess: false,
          //   orderedItem: [],
          //   orderAmount: finalPrice,
          //   subtotal: calculateTotal(ordereditems) - (discount || 0),
          //   gstPercentage: gst.gstPercentage || "",
          //   gstAmount: gst.gstAmount,
          //   cgstAmount: gst.cgstAmount,
          //   cgstPercentage: gst.cgstPercentage,
          //   sgstAmount: gst.sgstAmount,
          //   sgstPercentage: gst.sgstPercentage,
          //   contactNo: "",
          //   name: "",
          //   email: "",
          //   problemFood: "",
          //   problemService: "",
          //   timeOfOrder: new Date().toLocaleTimeString("en-US", {
          //     hour: "2-digit",
          //     minute: "2-digit",
          //     hour12: true,
          //   }),
          //   timeOfService: "",
          //   tableNo: "T-8",
          //   estimatedDeliveryTime: "",
          //   deliveryAddress: "",
          //   specialrequirements: specialRequirements,
          // };
          // ordereditems.map((er: any) => {
          //   return orderData.orderedItem.push(createOrderData(er));
          // });
          // dispatch(setFinalOrder(orderData));
          // console.log(orderData);
          // setIsFinalLoading(false);
          // router.push("/orderConfirmation");
          alert("Payment failed");
        }
      },
      modal: {
        ondismiss: function () {
          // Code to run when the checkout form is closed by the user
          console.log("Checkout form closed");
          setIsFinalLoading(false);

          // Clean up reCAPTCHA verifier
          // if (window.recaptchaVerifier) {
          //   console.log("Clearing recaptcha verifier");
          //   try {
          //     window.recaptchaVerifier.clear();
          //   } catch (error) {
          //     console.log("Error clearing recaptcha:", error);
          //   }
          //   window.recaptchaVerifier = null;
          // }

          // // Remove and recreate reCAPTCHA container to fully reset it
          // const recaptchaContainer = document.getElementById(
          //   "recaptcha-container"
          // );
          // if (recaptchaContainer && recaptchaContainer.parentNode) {
          //   const parent = recaptchaContainer.parentNode;
          //   const newContainer = document.createElement("div");
          //   newContainer.id = "recaptcha-container";
          //   parent.replaceChild(newContainer, recaptchaContainer);
          // }

          // // Remove reCAPTCHA badge if present
          // const recaptchaBadge = document.querySelector(".grecaptcha-badge");
          // if (recaptchaBadge && recaptchaBadge.parentNode) {
          //   recaptchaBadge.parentNode.removeChild(recaptchaBadge);
          // }
        },
      },
    };

    const payment = new (window as any).Razorpay(paymentData);
    payment.open();
  };

  const handlePhoneSubmit = async (phone?: string) => {
    setIsLoading(true);

    try {
      const formattedNumber =
        phone?.length === 10 ? `+${91}${phone}` : `+${91}${phoneNumber}`;
      console.log("Formatted phone number:", formattedNumber);
      console.log("Sending OTPs to email and phone...");
      setFNumber(formattedNumber);
      const phoneOtpRes: any = await authPhoneOtp(formattedNumber);
      console.log("phoneOtpRes:", phoneOtpRes);
      setVerificationId(phoneOtpRes.verificationId);
      setStage("otp");
      startCountdown(); // Start countdown here
      setIsLoading(false);
      return true;
    } catch (error) {
      setIsLoading(false);
      toast.error("Something went wrong");
      console.error("Error in handleRegisterSubmit:", error);
      return false;
    }
  };

  const handleOtpSubmit = async () => {
    setIsLoading(true); // Add loading state

    try {
      console.log("Verifying phone OTP...");
      const phoneVerified = await verifyOtp(verificationId, otp);
      console.log("phoneVerified:", phoneVerified);

      if (!phoneVerified) {
        toast.error("Invalid phone OTP");
        console.log("Invalid phone OTP");
        setIsLoading(false);
        return;
      }

      // Set state and show toast before navigation
      toast.success("Verification successful!");
      console.log("User verification successful!");
      localStorage.setItem("phone", fNumber);
      // const newUser = { ...user, phone: fNumber };
      // dispatch(setUser(newUser));

      stopCountdown();
      setStage("phone");
      setOtp("");
      setPhoneNumber("");
      setFNumber("");
      setIsLoading(false);
      setLoadScript(true);
      createOrder();
      setPhoneDrawerOpen(false);
      // Use replace to prevent back navigation to login
      // document.body.focus();
      // router.push("/");
    } catch (error) {
      toast.error("Verification failed");
      console.error("Error in handleOtpSubmit:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      console.log("Resending OTPs...");
      const phoneOtpRes: any = await resendOtp(fNumber);
      console.log("phoneOtpRes:", phoneOtpRes);

      if (phoneOtpRes) {
        setVerificationId(phoneOtpRes.verificationId);
        startCountdown(); // Restart countdown
        toast.success("OTPs resent successfully");
        console.log(
          "OTPs resent successfully. Verification ID:",
          phoneOtpRes.verificationId
        );
      }
    } catch (error) {
      toast.error("Failed to resend OTPs");
      console.error("Error in handleResendOtp:", error);
    }
  };

  return (
    <>
      <div id="recaptcha-container" />
      <div className="border-b border-[#f0f0f0] rounded-bl-3xl p-2 [box-shadow:var(--shadow-s)]">
        <div
          className="ml-2 w-7 h-8 border-2 border-muted rounded-lg box-shadow-lg flex items-center justify-center"
          onClick={() => router.back()}
        >
          <ChevronLeft className="h-6 w-6 " strokeWidth={3} />
        </div>
      </div>
      <div className="w-full max-w-md mx-auto p-4 space-y-4">
        {isPending && (
          <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="flex flex-col items-center gap-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="text-sm text-muted-foreground">
                Processing your order...
              </p>
            </div>
          </div>
        )}
        {loadScript && (
          <Script
            type="text/javascript"
            src="https://checkout.razorpay.com/v1/checkout.js"
          />
        )}

        <Card className="relative rounded-3xl [box-shadow:var(--shadow-s)]">
          <CardHeader className="p-4">
            <div className="flex items-center justify-between">
              <h1 className="text-lg font-medium">Order</h1>

              <HandPlatter className="h-6 w-6" />
            </div>
          </CardHeader>
          <CardContent className="p-3 space-y-6">
            {ordereditems.map((item: any, id: any) => (
              <div key={id} className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <div className="w-4 h-4 mt-1">
                    <div
                      className={cn(
                        "w-full h-full border rounded-sm",
                        item.item.nature === "Veg"
                          ? "border-green-500"
                          : "border-red-500"
                      )}
                    >
                      <div
                        className={cn(
                          "w-2 h-2 m-0.5 rounded-full",
                          item.item.nature === "Veg"
                            ? "bg-green-500"
                            : "bg-red-500"
                        )}
                      />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm">{item.item.name}</h3>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-muted-foreground">
                        {item.selectedType}
                      </p>
                      <Dot className="h-2 w-2 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground flex items-center">
                        <IndianRupee className="h-3 w-3" />
                        {item.item.price[item.selectedType]}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-right ">
                  <div className="inline-flex  items-center text-white rounded-md [background:var(--bg-red)] [box-shadow:var(--shadow-s)]">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        dispatch(decrement({ id: id }));
                        removeAfterZero(item, id);
                      }}
                    >
                      <Minus className="h-4 w-4 " />
                    </Button>
                    <span className="w-8 text-center">{item.count}</span>
                    <Drawer>
                      <DrawerTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handlePortionSelect(item)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </DrawerTrigger>
                      {activeItem &&
                        typeof activeItem.item.price === "object" && (
                          <DrawerContent className=" rounded-t-2xl">
                            <DrawerHeader>
                              <DrawerTitle>{activeItem.item.name}</DrawerTitle>
                            </DrawerHeader>
                            <DrawerDescription></DrawerDescription>
                            <div className="  px-4 ">
                              <RadioGroup
                                value={selectedPortion}
                                onValueChange={setSelectedPortion}
                                className="w-full flex items-center justify-between gap-3"
                              >
                                {Object.entries(activeItem.item.price).map(
                                  ([size, price]: any) => (
                                    <div
                                      key={size}
                                      className={`w-full p-4 rounded-lg [box-shadow:var(--shadow-inset)] ${
                                        selectedPortion === size
                                          ? "[box-shadow:var(--shadow-m)] bg-[#ff8080]"
                                          : ""
                                      }`}
                                    >
                                      <div className="flex items-center justify-between">
                                        <Label
                                          htmlFor={size}
                                          className="text-sm  text-muted-foreground font-semibold"
                                        >
                                          {size}
                                        </Label>
                                        <RadioGroupItem
                                          value={size}
                                          id={size}
                                          className="w-5 h-5"
                                        />
                                      </div>
                                      <div className=" pt-3 ">
                                        <span
                                          className={` flex items-center gap-1 ${
                                            selectedPortion === size
                                              ? "text-white"
                                              : "text-green-500"
                                          } text-lg font-bold leading-none`}
                                        >
                                          <IndianRupee
                                            className="h-3 w-3"
                                            strokeWidth={3}
                                          />
                                          {price}
                                        </span>
                                        <span className="text-sm text-muted-foreground font-light leading-none">
                                          per serving
                                        </span>
                                      </div>
                                    </div>
                                  )
                                )}
                              </RadioGroup>
                            </div>
                            <div className="flex gap-3 px-4 py-3">
                              <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => setActiveItem(null)}
                              >
                                Cancel
                              </Button>
                              <Button
                                className="w-full bg-[#FF8080] text-white [box-shadow:var(--shadow-m)] hover:bg-[#FF8080]/80"
                                onClick={() => addItemWithPortion(activeItem)}
                              >
                                Add
                              </Button>
                            </div>
                          </DrawerContent>
                        )}
                    </Drawer>
                  </div>
                  <p className="flex items-center mt-1 font-medium  justify-end">
                    <IndianRupee className="h-3 w-3" />
                    {item.item.price[item.selectedType]}
                  </p>
                </div>
              </div>
            ))}

            <hr
              className="w-full mt-4 border-t-2 border-dashed border-transparent"
              style={{
                borderImageSource:
                  "repeating-linear-gradient(to right, #f0f0f0 0, #f0f0f0 8px, transparent 10px, transparent 15px)",
                borderImageSlice: 1,
              }}
            />

            <div>
              <div
                className="flex items-center justify-between w-full p-3 border border-input  rounded-xl cursor-pointer [box-shadow:var(--shadow-s)]"
                onClick={() => {
                  handleSpecialRequestsOpen();
                }}
              >
                <span
                  className={
                    specialRequirements
                      ? "text-foreground text-xs"
                      : "text-muted-foreground text-xs"
                  }
                >
                  {specialRequirements || "Add special requests"}
                </span>
                <Pencil className="h-4 w-4 text-muted-foreground" />
              </div>

              <Drawer
                open={isSpecialRequestsOpen}
                onOpenChange={setIsSpecialRequestsOpen}
              >
                <DrawerContent className="h-auto max-h-[80vh] p-0 bg-slate-50">
                  <DrawerDescription></DrawerDescription>
                  <div className="flex flex-col h-full">
                    <DrawerHeader className="px-3 py-0 ">
                      <div className="flex items-center justify-between">
                        <DrawerTitle className="text-md font-semibold">
                          Add special instructions
                        </DrawerTitle>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleSpecialRequestsClear}
                          className="h-8 w-8"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </DrawerHeader>

                    <div className="flex-1 px-3 py-2">
                      <div className="space-y-4">
                        <div className="relative">
                          <Textarea
                            placeholder="Start typing instructions"
                            value={tempSpecialRequirements}
                            onChange={(e) =>
                              setTempSpecialRequirements(e.target.value)
                            }
                            className="min-h-[80px] resize-none rounded-xl text-xs"
                            maxLength={200}
                          />
                          <div className="absolute bottom-3 right-3 text-xs text-muted-foreground">
                            {tempSpecialRequirements.length}/200
                          </div>
                        </div>

                        <p className="text-xs text-red-500">
                          Order instructions are provided for convenience, but
                          merchant adherence cannot be guaranteed. No
                          refunds/cancellations is possible.
                        </p>
                      </div>
                    </div>

                    <DrawerFooter className="px-3 py-4 rounded-2xl">
                      <Button
                        onClick={handleSpecialRequestsAdd}
                        disabled={tempSpecialRequirements.length < 5}
                        className="bg-[#FF8080] text-white [box-shadow:var(--shadow-m)] hover:bg-[#FF8080]/80"
                      >
                        ADD
                      </Button>
                    </DrawerFooter>
                  </div>
                </DrawerContent>
              </Drawer>
            </div>
            {/* <div className="space-y-2 pt-4">
              <div className="flex justify-between">
                <span>MRP Total</span>
                <span>₹{calculateTotal(ordereditems)}</span>
              </div>
              {user?.tax?.restaurant   ? (
                <div className="flex justify-between">
                  <span>Taxes</span>
                  <span>
                    ₹{calculateTax(ordereditems, user?.tax?.restaurant).gstAmount}
                  </span>
                </div>
              ) : (
                ""
              )}

              <div className="flex justify-between font-medium pt-2 border-t">
                <span>Total Amount</span>
                <span>₹{calculateTotal(ordereditems)}</span>
                <span>
                      {user?.tax?.restaurant
                    ? `₹${
                        calculateTotal(ordereditems) +
                        calculateTax(ordereditems, user?.tax?.restaurant).gstAmount
                      }`
                    : `₹${calculateTotal(ordereditems)}`}
                </span>
              </div>
            </div> */}
          </CardContent>
        </Card>

        <Card className=" rounded-3xl mb-[100px] [box-shadow:var(--shadow-s)]">
          <CardHeader className="p-4">
            <div className="flex items-center justify-between">
              <h1 className="text-md font-medium">Payment Details</h1>

              <ChevronRight
                className="self-right h-4 w-4 cursor-pointer"
                strokeWidth={3}
                onClick={() => setIsPaymentDetailsOpen(true)}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-2 pb-4 px-3">
            <div className="space-y-4">
              <div className="flex items-center justify-between w-full">
                <p className="text-xs font-semibold text-muted-foreground">
                  To Pay
                </p>
                <p className="text-xs flex items-center font-bold">
                  <IndianRupee className="h-3 w-3" /> {finalPrice}
                </p>
                {/* I can minus the discount amount here */}
              </div>
              <div className="flex items-center justify-between w-full">
                <p className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                  Total savings with discount
                  <CircleHelp className="h-4 w-4 cursor-pointer text-[#FF8080]" />
                </p>
                <p className="text-xs text-green-500 font-bold flex items-center ">
                  -<IndianRupee className="h-3 w-3" />
                  {discount || 0}
                </p>
              </div>
              {coupon ? (
                <div className="flex items-center justify-between w-full px-2 py-1 rounded-xl bg-pink-200/50 gap-2 [box-shadow:var(--shadow-s)]">
                  <div className="text-xs flex-1 flex flex-wrap items-center gap-1">
                    You saved
                    <span className="text-green-500 text-md font-semibold flex items-center ">
                      <IndianRupee className="h-3 w-3" />
                      {discount}
                    </span>
                    with
                    <span className="text-blue-500 text-md font-semibold">
                      {coupon.code}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    className="p-0 text-xs text-blue-500 underline flex-shrink-0"
                    onClick={() => {
                      setCoupon(null);
                      setDiscount(0);
                    }}
                  >
                    remove
                  </Button>
                </div>
              ) : (
                <div
                  className="text-xs text-muted-foreground cursor-pointer "
                  onClick={() => setIsCouponDrawerOpen(true)}
                >
                  Apply Coupon
                </div>
              )}

              <Drawer
                open={isCouponDrawerOpen}
                onOpenChange={setIsCouponDrawerOpen}
              >
                <DrawerContent className="rounded-t-2xl">
                  <DrawerDescription></DrawerDescription>
                  <DrawerHeader className="text-left">
                    <DrawerTitle className="text-sm font-semibold">
                      Add Coupon for extra savings
                    </DrawerTitle>
                  </DrawerHeader>

                  <div className="px-4">
                    <Input
                      placeholder="Enter code"
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(e.target.value.toUpperCase())
                      }
                      className="rounded-lg mb-2"
                      autoFocus
                    />
                  </div>
                  <DrawerFooter className="px-3 py-4  bg-background rounded-2xl">
                    <Button
                      className="flex-1 bg-[#FF8080] text-white [box-shadow:var(--shadow-m)] hover:bg-[#FF8080]/80"
                      onClick={handleCouponApply}
                      disabled={isCouponLoading || couponInput.length < 4}
                    >
                      Apply
                      {isCouponLoading && (
                        <Icons.spinner className="ml-2 h-4 w-4 animate-spin" />
                      )}
                    </Button>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>

              <Drawer
                open={isPaymentDetailsOpen}
                onOpenChange={setIsPaymentDetailsOpen}
              >
                <DrawerContent className="rounded-t-2xl bg-[#f0f0f0]">
                  <DrawerDescription></DrawerDescription>
                  <DrawerHeader className="text-left pb-0 pt-1 ">
                    <DrawerTitle className="text-lg font-semibold">
                      Payment Details
                    </DrawerTitle>
                  </DrawerHeader>

                  <div className="m-3 my-1 px-4 pb-4 py-3 space-y-4 bg-white rounded-2xl [box-shadow:var(--shadow-s)]">
                    <div className="flex justify-between items-center">
                      <span className="text-xs  text-muted-foreground">
                        Item amount({ordereditems.length})
                      </span>
                      <span className="text-xs font-bold flex items-center ">
                        <IndianRupee className="h-3 w-3" />
                        {calculateTotal(ordereditems)}
                      </span>
                    </div>

                    {coupon && (
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-green-600">
                          Savings with {coupon.code}
                        </span>
                        <span className="text-xs text-green-600 font-bold flex items-center">
                          - <IndianRupee className="h-3 w-3" />
                          {discount}
                        </span>
                      </div>
                    )}

                    {coupon && (
                      <div className="flex justify-between items-center bg-pink-200/50 p-2 rounded-lg [box-shadow:var(--shadow-s)]">
                        <span className="text-xs">{coupon.code} Applied</span>
                        <Trash2
                          className="h-3 w-3 cursor-pointer"
                          onClick={() => {
                            setCoupon(null);
                            setDiscount(0);
                          }}
                          strokeWidth={3}
                        />
                      </div>
                    )}

                    <div className="flex justify-between items-center font-medium">
                      <span className="text-xs text-muted-foreground">
                        Sub Total
                      </span>
                      <span className="text-xs font-bold flex items-center">
                        <IndianRupee className="h-3 w-3" />
                        {calculateTotal(ordereditems) - (discount || 0)}
                      </span>
                    </div>
                    <Popover>
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <span className="text-xs text-muted-foreground">
                            Taxes and charges
                          </span>
                          <PopoverTrigger>
                            <Info className="h-4 w-4 text-muted-foreground" />
                          </PopoverTrigger>
                        </div>
                        <span className="text-xs font-bold flex items-center">
                          <IndianRupee className="h-3 w-3" />
                          {user?.tax
                            ? calculateTax(
                                calculateTotal(ordereditems) - (discount || 0),
                                calculateTotal(ordereditems) - (discount || 0),
                                user?.tag === "hotel" ? "dining" : "restaurant",
                                user?.tax
                              ).gstAmount
                            : 0}
                        </span>
                      </div>

                      <PopoverContent
                        className="w-60 p-0 bg-purple-50 rounded-xl"
                        side="bottom"
                        align="center"
                      >
                        <div className="px-6 py-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs">Taxes</span>
                            <span className="text-xs flex items-center ">
                              <IndianRupee className="h-3 w-3" />
                              {user?.tax
                                ? calculateTax(
                                    calculateTotal(ordereditems) -
                                      (discount || 0),
                                    calculateTotal(ordereditems) -
                                      (discount || 0),
                                    user?.tag === "hotel"
                                      ? "dining"
                                      : "restaurant",
                                    user?.tax
                                  ).gstAmount
                                : 0}
                            </span>
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>

                    <Separator />

                    <div className="flex justify-between items-center font-semibold text-xs">
                      <span>To Pay</span>
                      <span className="font-bold flex items-center gap-1 text-sm">
                        <IndianRupee className="h-3 w-3" strokeWidth={3} />
                        {finalPrice}
                      </span>
                    </div>
                  </div>
                </DrawerContent>
              </Drawer>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between fixed bottom-0 rounded-t-2xl left-0 right-0 bg-white border-t px-4 py-2  ">
          {/* <div className="flex items-center">
            <span className="text-sm text-muted-foreground">TOTAL</span>
            <span className="text-xl font-semibold ml-3">
              {user?.tax?.restaurant
                ? `₹${
                    calculateTotal(ordereditems) +
                    calculateTax(ordereditems, user?.tax?.restaurant).gstAmount -
                    (coupon?.discount || 0)
                  }`
                : `₹${calculateTotal(ordereditems) - (coupon?.discount || 0)}`}
            </span>
          </div> */}

          <Button
            className="w-full font-semibold py-6  bg-[#FF8080] text-white [box-shadow:var(--shadow-m)] hover:bg-[#FF8080]/80"
            onClick={() => handlePlaceOrder()}
            disabled={isFinalLoading}
          >
            Pay
            <span className="flex items-center">
              <IndianRupee className="h-2 w-2" strokeWidth={3} />
              {finalPrice}
            </span>
            {isFinalLoading && (
              <Icons.spinner className="ml-2 h-4 w-4 animate-spin" />
            )}
          </Button>
        </div>
      </div>
      <Drawer
        open={phoneDrawerOpen}
        onOpenChange={(open) => {
          if (!open) {
            setPhoneDrawerOpen(false);
            setIsFinalLoading(false);
          }
        }}
      >
        <DrawerContent className="rounded-t-3xl">
          <DrawerDescription></DrawerDescription>

          <DrawerHeader>
            <DrawerTitle>
              {stage === "phone" ? (
                "Enter your phone number"
              ) : (
                <div className="flex flex-col gap-1 ">
                  <span className="text-md font-bold">Verify with OTP</span>
                  <span className="text-xs text-muted-foreground tracking-wide">
                    Sent via SMS to {user?.phone || phoneNumber}
                  </span>
                  {user?.tag === "restaurant" && (
                    <span
                      className="text-xs text-[#FF8080] tracking-wide "
                      onClick={() => {
                        setStage("phone");
                        setPhoneNumber("");
                        stopCountdown();
                        setOtp("");
                      }}
                    >
                      Change number?
                    </span>
                  )}
                </div>
              )}
            </DrawerTitle>
          </DrawerHeader>

          <div className="space-y-4 px-3 py-2">
            {stage === "phone" && (
              <Input
                placeholder="Enter your phone number"
                value={phoneNumber}
                onChange={(e) => {
                  if (/^\d{0,10}$/.test(e.target.value)) {
                    setPhoneNumber(e.target.value);
                  }
                }}
                className="rounded-lg "
                maxLength={10}
                minLength={10}
                pattern="[0-9]*"
                inputMode="numeric"
                type="tel"
                required
                aria-invalid={false}
                aria-describedby="phone-error"
                autoFocus
              />
            )}
            {stage === "otp" && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-center ">
                  <InputOTP
                    maxLength={6}
                    value={otp}
                    onChange={(value) => setOtp(value)}
                    onComplete={handleOtpSubmit}
                    autoFocus
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                    </InputOTPGroup>
                    <InputOTPSeparator />
                    <InputOTPGroup>
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                <div className="text-right text-sm text-gray-500">
                  {count > 0 ? (
                    `Resend OTP in ${count}s`
                  ) : (
                    <Button
                      variant="ghost"
                      className="h-6 text-sm text-blue-500 py-0"
                      onClick={handleResendOtp}
                      disabled={isLoading}
                    >
                      {isLoading ? "Resending OTP..." : "Resend OTP"}
                      {isLoading && (
                        <Icons.spinner className="ml-2 h-4 w-4 animate-spin" />
                      )}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          <DrawerFooter className="px-3 py-2 bg-background rounded-2xl ">
            <Button
              className="flex-1 py-3  bg-[#FF8080] text-white [box-shadow:var(--shadow-m)] hover:bg-[#FF8080]/80"
              onClick={() =>
                stage === "phone" ? handlePhoneSubmit() : handleOtpSubmit()
              }
              disabled={
                isLoading ||
                phoneNumber.length !== 10 ||
                (stage === "otp" && otp.length !== 6)
              }
            >
              {stage === "phone" ? "Continue" : "Verify"}
              {isLoading && (
                <Icons.spinner className="ml-2 h-4 w-4 animate-spin" />
              )}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}

// {
/* <Drawer open={isSpecialRequestsOpen} onOpenChange={setIsSpecialRequestsOpen}>
  <DrawerContent className="h-auto max-h-[80vh] p-0">
    <div className="flex flex-col h-full">
      <DrawerHeader className="px-6 py-4 border-b">
        <div className="flex items-center justify-between">
          <DrawerTitle className="text-lg font-semibold">
            Add special instructions
          </DrawerTitle>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSpecialRequestsClear}
            className="h-8 w-8"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </DrawerHeader>

      <div className="flex-1 px-6 py-4">
        <div className="space-y-4">
          <div className="relative">
            <Textarea
              placeholder="Start typing instructions"
              value={tempSpecialRequirements}
              onChange={(e) => setTempSpecialRequirements(e.target.value)}
              className="min-h-[120px] resize-none"
              maxLength={200}
            />
            <div className="absolute bottom-3 right-3 text-xs text-muted-foreground">
              {tempSpecialRequirements.length}/200
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            Order instructions are provided for convenience, but merchant
            adherence cannot be guaranteed. No refunds/cancellations is
            possible.
          </p>
        </div>
      </div>

      <DrawerFooter className="px-6 py-4 border-t bg-background">
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={handleSpecialRequestsCancel}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSpecialRequestsAdd}
            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800"
          >
            ADD
          </Button>
        </div>
      </DrawerFooter>
    </div>  
  </DrawerContent>
</Drawer>; */
// }
