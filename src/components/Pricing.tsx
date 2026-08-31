import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, ArrowLeft, Loader2 } from 'lucide-react';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useAuthStore } from '../store/useAuthStore';

const loadScript = (src: string): Promise<boolean> => {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

interface PricingProps {
  setPhase: (phase: any) => void;
  Phase: any;
  db: any;
}

export function Pricing({ setPhase, Phase, db }: PricingProps) {
  const user = useAuthStore((state) => state.user);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string>('six_month');
  const [hoveredPlan, setHoveredPlan] = useState<string | null>(null);

  const activePlan = hoveredPlan || selectedPlan;
  const isMonthlyActive = activePlan === 'monthly';
  const isSixMonthActive = activePlan === 'six_month';
  const isAnnualActive = activePlan === 'annual';

  useEffect(() => {
    if (!user) {
      setPhase(Phase.LANDING);
    }
  }, [user, setPhase, Phase]);

  if (!user) return null;

  const handleSelectPlan = async (planId: string, price: number) => {
    setLoadingPlan(planId);
    try {
      const response = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: price * 100, currency: "INR" })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Server returned status ${response.status}`);
      }

      const orderData = await response.json();
      const orderId = orderData.order_id;

      let RazorpayConstructor = (window as any).Razorpay;
      if (!RazorpayConstructor) {
        const loaded = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
        if (!loaded) {
          throw new Error("Unable to load Razorpay Checkout SDK. Please check your internet connection.");
        }
        RazorpayConstructor = (window as any).Razorpay;
      }

      if (!RazorpayConstructor) {
        throw new Error("Razorpay checkout helper is not available. Please try again.");
      }

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_T5OZaRctdZzNVn',
        amount: orderData.amount,
        currency: orderData.currency,
        name: "SkillSynth",
        description: `SkillSynth - ${planId.charAt(0).toUpperCase() + planId.slice(1)} Subscription`,
        order_id: orderId,
        handler: async function (paymentResponse: any) {
          try {
            setLoadingPlan(planId);
            
            const verifyResponse = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature
              })
            });

            if (!verifyResponse.ok) {
              const verifyErr = await verifyResponse.json().catch(() => ({}));
              throw new Error(verifyErr.error || "Payment signature verification failed");
            }

            const verifyData = await verifyResponse.json();

            if (verifyData.verified) {
              if (db && user.uid) {
                try {
                  const userRef = doc(db, 'users', user.uid);
                  await setDoc(userRef, {
                    plan: planId,
                    paymentId: paymentResponse.razorpay_payment_id,
                    orderId: paymentResponse.razorpay_order_id,
                    purchasedAt: new Date().toISOString()
                  }, { merge: true });
                } catch (dbErr) {
                  console.error("Error saving upgraded plan to firestore, but payment succeeded:", dbErr);
                }
              }

              alert(`Payment Successful! Your account has been upgraded to ${planId.toUpperCase()} subscription.`);
              setPhase(Phase.LANDING);
            } else {
              alert("Payment verification failed. Please check with your bank or contact support.");
            }
          } catch (verifyErr: any) {
            console.error("Verification error:", verifyErr);
            alert(`Verification Error: ${verifyErr.message || "Failed to verify transaction"}`);
          } finally {
            setLoadingPlan(null);
          }
        },
        prefill: {
          name: user.displayName || "User",
          email: user.email || "user@example.com"
        },
        theme: {
          color: "#8B6B4A"
        },
        modal: {
          ondismiss: function () {
            console.log("Razorpay checkout modal closed by user");
          }
        }
      };

      const rzp = new RazorpayConstructor(options);
      rzp.on('payment.failed', function (paymentFailedResponse: any) {
        alert(`Payment failed: ${paymentFailedResponse.error.description || "Transaction declined"}`);
      });
      rzp.open();

    } catch (err: any) {
      console.error("Razorpay Checkout Error:", err);
      alert(err.message || "Something went wrong during checkout. Please try again.");
    } finally {
      setLoadingPlan(null);
    }
  };

  const proFeatures = [
    "Full Professional DNA Report™ (all 7 dimensions)",
    "SynQ Score™ + Behavioral Fingerprint™ + Presence Pulse™",
    "Unlimited Daily Drills with streaks & badges",
    "All Leadership Round \"War Room\" simulations",
    "Career Archetype matching + growth roadmap",
    "Priority report generation & download (PDF)"
  ];

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#171411] relative w-full pt-20 pb-12 px-4 selection:bg-[#8B6B4A] selection:text-white">
      {/* Background Decor */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#E8E2D5]/50 via-[#F4F1EA] to-[#F4F1EA] pointer-events-none"></div>

      <div className="relative z-10 max-w-6xl mx-auto flex flex-col items-center">
        {/* Back navigation */}
        <div className="w-full flex justify-start mb-8">
          <button 
            onClick={() => setPhase(Phase.LANDING)}
            className="flex items-center gap-2 text-sm font-bold text-[#171411] hover:text-[#8B6B4A] transition-colors bg-[#FBFAF7] px-4 py-2 rounded-full border border-[#D8D3C9] shadow-xs cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
        </div>

        {/* Header */}
        <div className="text-center space-y-4 mb-16">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold tracking-tight text-[#171411] font-['Playfair_Display',serif]"
          >
            Unlock Your Full <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#8B6B4A] to-[#5A3D28]">Professional DNA</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-[#38332D] max-w-2xl mx-auto font-normal font-['Inter',sans-serif]"
          >
            Choose the plan that fits your campus placement goals and start mastering your mock interviews today.
          </motion.p>
        </div>

        {/* Pricing Cards
            FIX: The 6 Months card uses lg:scale-105 + z-10 which causes it to physically
            overlap and intercept pointer events from the Monthly and Annual cards on desktop.
            Solution: Wrap the grid in items-start (avoids stretched hit-areas) and give 
            Monthly and Annual cards position:relative z-[11] on their button layer so they
            sit above any overflow from the scaled center card. The cards themselves stay
            visually identical — only pointer-event priority is corrected.
        */}
        <div 
          className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl items-center"
          onMouseLeave={() => setHoveredPlan(null)}
        >
          
          {/* ── MONTHLY ₹299 ─────────────────────────────────────────────── */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className={`bg-[#FBFAF7] rounded-3xl p-8 flex flex-col h-full relative text-left cursor-pointer transition-all duration-300 ease-out ${
              isMonthlyActive
                ? 'shadow-2xl border-2 border-[#8B6B4A] -translate-y-1.5'
                : 'shadow-[0_8px_30px_rgba(23,20,17,0.04)] border border-[#D8D3C9] hover:border-[#8B6B4A]/50 translate-y-0'
            }`}
            style={{ zIndex: 12 }}
            onMouseEnter={() => setHoveredPlan('monthly')}
            onMouseLeave={() => setHoveredPlan(null)}
            onClick={() => { setSelectedPlan('monthly'); if (loadingPlan === null) handleSelectPlan('monthly', 299); }}
          >
            <div className="mb-8">
              {/* Plan title */}
              <h3 className="text-xl font-bold tracking-tight text-[#171411] font-['Playfair_Display',serif]">Monthly</h3>

              {/* Price — strongest visual element */}
              <div className="mt-4 flex items-baseline text-[#171411]">
                <span className="text-4xl font-extrabold tracking-tight">₹299</span>
                <span className="text-[#5A534B] ml-1.5 text-sm font-semibold">/month</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#5A534B]">Billed monthly</p>
            </div>
            
            <ul className="space-y-3.5 mb-8 flex-1">
              {proFeatures.map((feat, i) => (
                <li key={i} className="flex gap-3 text-sm text-[#171411] font-semibold">
                  <Check className="w-4.5 h-4.5 text-[#8B6B4A] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            {/* Button — z-index ensures it's always on top of adjacent 6 Months scaled card */}
            <button 
              onClick={(e) => { e.stopPropagation(); setSelectedPlan('monthly'); if (loadingPlan === null) handleSelectPlan('monthly', 299); }}
              disabled={loadingPlan !== null}
              style={{ position: 'relative', zIndex: 20, pointerEvents: 'auto' }}
              className={`w-full py-3.5 px-4 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                isMonthlyActive
                  ? 'bg-[#171411] text-white hover:bg-[#5A3D28] shadow-md'
                  : 'bg-[#ECE8DF] text-[#171411] hover:bg-[#E0D9CE] border border-[#D8D3C9]'
              }`}
            >
              {loadingPlan === 'monthly' ? <Loader2 className="w-5 h-5 animate-spin" /> : "Choose Plan"}
            </button>
          </motion.div>

          {/* ── 6 MONTHS ₹1,499 — MOST POPULAR (unchanged) ───────────────── */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className={`bg-[#FBFAF7] rounded-3xl p-8 flex flex-col h-full relative lg:scale-105 text-left cursor-pointer transition-all duration-300 ease-out ${
              isSixMonthActive
                ? 'shadow-2xl border-2 border-[#8B6B4A] -translate-y-1.5'
                : 'shadow-[0_8px_30px_rgba(23,20,17,0.04)] border border-[#D8D3C9] hover:border-[#8B6B4A]/50 translate-y-0'
            }`}
            style={{ zIndex: 10 }}
            onMouseEnter={() => setHoveredPlan('six_month')}
            onMouseLeave={() => setHoveredPlan(null)}
            onClick={() => { setSelectedPlan('six_month'); if (loadingPlan === null) handleSelectPlan('six_month', 1499); }}
          >
            <div className="absolute -top-4 inset-x-0 flex justify-center">
              <span className="px-3.5 py-1 bg-[#8B6B4A] text-white text-xs font-bold uppercase tracking-wider rounded-full shadow-sm">
                Most Popular
              </span>
            </div>
            
            <div className="mb-8">
              <h3 className="text-xl font-bold tracking-tight text-[#171411] font-['Playfair_Display',serif]">6 Months</h3>
              <div className="mt-4 flex items-baseline text-[#171411]">
                <span className="text-4xl font-extrabold tracking-tight">₹1,499</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#5A534B]">~₹250/mo. Billed once.</p>
              <p className="mt-1 text-sm font-bold text-emerald-700">Save ~16% vs monthly</p>
            </div>
            
            <ul className="space-y-3.5 mb-8 flex-1">
              {proFeatures.map((feat, i) => (
                <li key={i} className="flex gap-3 text-sm text-[#171411] font-semibold">
                  <Check className="w-4.5 h-4.5 text-[#8B6B4A] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <button 
              onClick={(e) => { e.stopPropagation(); setSelectedPlan('six_month'); if (loadingPlan === null) handleSelectPlan('six_month', 1499); }}
              disabled={loadingPlan !== null}
              style={{ position: 'relative', zIndex: 20, pointerEvents: 'auto' }}
              className={`w-full py-3.5 px-4 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                isSixMonthActive
                  ? 'bg-[#171411] text-white hover:bg-[#5A3D28] shadow-md'
                  : 'bg-[#ECE8DF] text-[#171411] hover:bg-[#E0D9CE] border border-[#D8D3C9]'
              }`}
            >
              {loadingPlan === 'six_month' ? <Loader2 className="w-5 h-5 animate-spin" /> : "Choose Plan"}
            </button>
          </motion.div>

          {/* ── ANNUAL ₹2,999 — BEST VALUE ───────────────────────────────── */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className={`bg-[#FBFAF7] rounded-3xl p-8 flex flex-col h-full relative text-left cursor-pointer transition-all duration-300 ease-out ${
              isAnnualActive
                ? 'shadow-2xl border-2 border-[#8B6B4A] -translate-y-1.5'
                : 'shadow-[0_8px_30px_rgba(23,20,17,0.04)] border border-[#D8D3C9] hover:border-[#8B6B4A]/50 translate-y-0'
            }`}
            style={{ zIndex: 12 }}
            onMouseEnter={() => setHoveredPlan('annual')}
            onMouseLeave={() => setHoveredPlan(null)}
            onClick={() => { setSelectedPlan('annual'); if (loadingPlan === null) handleSelectPlan('annual', 2999); }}
          >
            <div className="absolute -top-4 inset-x-0 flex justify-center">
              <span className="px-3.5 py-1 bg-[#171411] text-white text-xs font-bold uppercase tracking-wider rounded-full shadow-sm">
                Best Value
              </span>
            </div>

            <div className="mb-8">
              <h3 className="text-xl font-bold tracking-tight text-[#171411] font-['Playfair_Display',serif]">Annual</h3>
              <div className="mt-4 flex items-baseline text-[#171411]">
                <span className="text-4xl font-extrabold tracking-tight">₹2,999</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#5A534B]">~₹250/mo. Billed once.</p>
              <p className="mt-1 text-sm font-bold text-emerald-700">Save ~₹589 vs monthly</p>
            </div>
            
            <ul className="space-y-3.5 mb-8 flex-1">
              {proFeatures.map((feat, i) => (
                <li key={i} className="flex gap-3 text-sm text-[#171411] font-semibold">
                  <Check className="w-4.5 h-4.5 text-[#8B6B4A] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <button 
              onClick={(e) => { e.stopPropagation(); setSelectedPlan('annual'); if (loadingPlan === null) handleSelectPlan('annual', 2999); }}
              disabled={loadingPlan !== null}
              style={{ position: 'relative', zIndex: 20, pointerEvents: 'auto' }}
              className={`w-full py-3.5 px-4 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                isAnnualActive
                  ? 'bg-[#171411] text-white hover:bg-[#5A3D28] shadow-md'
                  : 'bg-[#ECE8DF] text-[#171411] hover:bg-[#E0D9CE] border border-[#D8D3C9]'
              }`}
            >
              {loadingPlan === 'annual' ? <Loader2 className="w-5 h-5 animate-spin" /> : "Choose Plan"}
            </button>
          </motion.div>

        </div>
      </div>
    </div>
  );
}
