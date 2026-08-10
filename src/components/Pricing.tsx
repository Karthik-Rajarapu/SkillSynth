import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, ArrowLeft, Loader2 } from 'lucide-react';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useAuthStore } from '../store/useAuthStore';

const loadScript = (src: string): Promise<boolean> => {
  return new Promise((resolve) => {
    // Check if script is already present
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

  useEffect(() => {
    if (!user) {
      setPhase(Phase.LANDING);
    }
  }, [user, setPhase, Phase]);

  if (!user) return null;

  const handleSelectPlan = async (planId: string, price: number) => {
    setLoadingPlan(planId);
    try {
      // 1. Create order on the backend
      const response = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: price * 100, currency: "INR" }) // amount in paise
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Server returned status ${response.status}`);
      }

      const orderData = await response.json();
      const orderId = orderData.order_id;

      // 2. Get the global Razorpay checkout constructor or load dynamically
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
            
            // Send verification details to server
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
              // 3. Write successful plan to Firestore if DB is available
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
          color: "#4f46e5"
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 relative w-full pt-20 pb-12 px-4 selection:bg-indigo-900/30">
      {/* Background Decor */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-50/50 dark:from-indigo-900/10 via-slate-50 dark:via-slate-950 to-slate-50 dark:to-slate-950 pointer-events-none"></div>

      <div className="relative z-10 max-w-6xl mx-auto flex flex-col items-center">
        {/* Back navigation */}
        <div className="w-full flex justify-start mb-8">
          <button 
            onClick={() => setPhase(Phase.LANDING)}
            className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors bg-white dark:bg-slate-900 px-4 py-2 rounded-full border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer"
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
            className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Unlock Your Full <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 dark:from-indigo-400 to-purple-600 dark:to-purple-400">Professional DNA</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto"
          >
            Choose the plan that fits your campus placement goals and start mastering your mock interviews today.
          </motion.p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl items-center">
          
          {/* Monthly */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 flex flex-col h-full relative group hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
          >
            <div className="mb-8">
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">Monthly</h3>
              <div className="mt-4 flex items-baseline text-slate-900 dark:text-slate-100">
                <span className="text-4xl font-bold tracking-tight">₹299</span>
                <span className="text-slate-500 dark:text-slate-400 ml-1">/month</span>
              </div>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Billed monthly</p>
            </div>
            
            <ul className="space-y-4 mb-8 flex-1">
              {proFeatures.map((feat, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-600 dark:text-slate-300">
                  <Check className="w-5 h-5 text-indigo-500 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <button 
              onClick={() => handleSelectPlan('monthly', 299)}
              disabled={loadingPlan !== null}
              className="w-full py-3 px-4 rounded-xl font-semibold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {loadingPlan === 'monthly' ? <Loader2 className="w-5 h-5 animate-spin" /> : "Choose Plan"}
            </button>
          </motion.div>

          {/* 6 Months - Highlighted */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-2xl border-2 border-indigo-500 dark:border-indigo-400 flex flex-col h-full relative lg:scale-105 z-10"
          >
            <div className="absolute -top-4 inset-x-0 flex justify-center">
              <span className="px-3 py-1 bg-indigo-500 dark:bg-indigo-600 text-white text-xs font-bold uppercase tracking-wider rounded-full shadow-sm">
                Most Popular
              </span>
            </div>
            
            <div className="mb-8">
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">6 Months</h3>
              <div className="mt-4 flex items-baseline text-slate-900 dark:text-slate-100">
                <span className="text-4xl font-bold tracking-tight">₹1,499</span>
              </div>
              <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">~₹250/mo. Billed once.</p>
              <p className="mt-1 text-sm font-bold text-emerald-500 dark:text-emerald-400">Save ~16% vs monthly</p>
            </div>
            
            <ul className="space-y-4 mb-8 flex-1">
              {proFeatures.map((feat, i) => (
                <li key={i} className="flex gap-3 text-sm flex-1 text-slate-700 dark:text-slate-300 font-medium">
                  <Check className="w-5 h-5 text-indigo-500 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <button 
              onClick={() => handleSelectPlan('six_month', 1499)}
              disabled={loadingPlan !== null}
              className="w-full py-3 px-4 rounded-xl font-semibold bg-indigo-600 dark:bg-indigo-500 text-white hover:bg-indigo-700 dark:hover:bg-indigo-600 shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {loadingPlan === 'six_month' ? <Loader2 className="w-5 h-5 animate-spin" /> : "Choose Plan"}
            </button>
          </motion.div>

          {/* Annual */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 flex flex-col h-full relative group hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
          >
            <div className="absolute -top-4 inset-x-0 flex justify-center">
              <span className="px-3 py-1 bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider rounded-full shadow-sm border border-slate-700/50">
                Best Value
              </span>
            </div>

            <div className="mb-8">
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">Annual</h3>
              <div className="mt-4 flex items-baseline text-slate-900 dark:text-slate-100">
                <span className="text-4xl font-bold tracking-tight">₹2,999</span>
              </div>
              <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">~₹250/mo. Billed once.</p>
              <p className="mt-1 text-sm font-bold text-emerald-500 dark:text-emerald-400">Save ~₹589 vs monthly</p>
            </div>
            
            <ul className="space-y-4 mb-8 flex-1">
              {proFeatures.map((feat, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-600 dark:text-slate-300">
                  <Check className="w-5 h-5 text-indigo-500 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <button 
              onClick={() => handleSelectPlan('annual', 2999)}
              disabled={loadingPlan !== null}
              className="w-full py-3 px-4 rounded-xl font-semibold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {loadingPlan === 'annual' ? <Loader2 className="w-5 h-5 animate-spin" /> : "Choose Plan"}
            </button>
          </motion.div>

        </div>
      </div>
    </div>
  );
}
