import React from 'react';
import { Phase } from '../types';
import { ArrowLeft } from 'lucide-react';

const PageLayout = ({ title, children, setPhase }: { title: string; children: React.ReactNode; setPhase: (phase: Phase) => void }) => (
  <div className="min-h-screen bg-[#F2EBDC] dark:bg-[#070D1E] text-[#2C241D] dark:text-[#F8FAFC] py-12 px-4 sm:px-6 lg:px-8">
    <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 shadow-sm rounded-2xl p-8 border border-slate-200 dark:border-slate-800">
      <button 
        onClick={() => setPhase(Phase.LANDING)}
        className="flex items-center text-sm font-medium text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Home
      </button>
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight">{title}</h1>
      <div className="prose dark:prose-invert prose-indigo max-w-none text-slate-600 dark:text-slate-300 space-y-6 text-left">
        {children}
      </div>
    </div>
  </div>
);

export const PrivacyPolicy = ({ setPhase }: { setPhase: (phase: Phase) => void }) => (
  <PageLayout title="Privacy Policy" setPhase={setPhase}>
    <p>Last updated: June 15, 2026</p>
    <p>At SkillSynth, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website and use our service.</p>
    
    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">1. Information We Collect</h3>
    <p>We may collect information about you in a variety of ways, including:</p>
    <ul className="list-disc pl-6 space-y-2">
      <li><strong>Personal Data:</strong> Personally identifiable information, such as your name, email address, and demographic information that you voluntarily give to us when you register.</li>
      <li><strong>Audio Data:</strong> Voice recordings provided during interview sessions, which are transcribed into text for analysis. We do not store raw audio data permanently.</li>
      <li><strong>Usage Data:</strong> Information our servers automatically collect when you access the site, such as your IP address, browser type, and operating system.</li>
    </ul>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">2. How We Use Your Information</h3>
    <p>We use the information we collect to:</p>
    <ul className="list-disc pl-6 space-y-2">
      <li>Provide, operate, and maintain our application.</li>
      <li>Improve, personalize, and expand our application.</li>
      <li>Process your transactions and send related information.</li>
      <li>Analyze how you use our application to enhance features via AI assessments.</li>
    </ul>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">3. Data Security</h3>
    <p>We use administrative, technical, and physical security measures to help protect your personal information. While we have taken reasonable steps to secure the personal information you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable.</p>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">4. Contact Us</h3>
    <p>If you have questions or comments about this Privacy Policy, please contact us at skillsynth.co@gmail.com.</p>
  </PageLayout>
);

export const TermsOfService = ({ setPhase }: { setPhase: (phase: Phase) => void }) => (
  <PageLayout title="Terms of Service" setPhase={setPhase}>
    <p>Last updated: June 15, 2026</p>
    <p>Please read these Terms of Service carefully before using the SkillSynth platform.</p>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">1. Agreement to Terms</h3>
    <p>By accessing or using our Service, you agree to be bound by these Terms. If you disagree with any part of the terms then you may not access the Service.</p>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">2. Description of Service</h3>
    <p>SkillSynth provides an AI-driven interview preparation and feedback platform. The feedback generated is for educational purposes and should not be construed as guaranteed hiring advice or professional psychological assessment.</p>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">3. User Accounts</h3>
    <p>When you create an account with us, you must provide us with information that is accurate, complete, and current at all times. Failure to do so constitutes a breach of the Terms, which may result in immediate termination of your account on our Service.</p>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">4. Acceptable Use</h3>
    <p>You agree not to use the Service to:</p>
    <ul className="list-disc pl-6 space-y-2">
      <li>Violate any local, state, or international laws or regulations.</li>
      <li>Use the service to transmit malicious code or malware.</li>
      <li>Attempt to reverse engineer the AI generation processes.</li>
    </ul>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">5. Payments and Subscriptions</h3>
    <p>Some features of the Service may be billed on a subscription basis or one-time payment. You will be billed in advance on a recurring and periodic basis. Payment details and processing are subject to the policies of our third-party payment gateways.</p>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">Contact</h3>
    <p>For any questions regarding these terms, please contact us at skillsynth.co@gmail.com.</p>
  </PageLayout>
);

export const RefundPolicy = ({ setPhase }: { setPhase: (phase: Phase) => void }) => (
  <PageLayout title="Refund Policy" setPhase={setPhase}>
    <p>Last updated: June 15, 2026</p>
    <p>At SkillSynth, we strive to ensure our users are fully satisfied with our AI interview simulation tools.</p>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">1. Eligibility for Refund</h3>
    <p>We offer a straightforward refund policy. If you are not completely satisfied with your purchase, you may be eligible for a refund under the following conditions:</p>
    <ul className="list-disc pl-6 space-y-2">
      <li>The refund request is made within <strong>7 days</strong> of the original purchase date.</li>
      <li>You have completed <strong>fewer than 3 full interview simulations</strong> on the platform.</li>
      <li>The account has not been banned or suspended for violating our Terms of Service.</li>
    </ul>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">2. Non-refundable Circumstances</h3>
    <p>Refunds will not be issued in cases where:</p>
    <ul className="list-disc pl-6 space-y-2">
      <li>The refund request is made after 7 days of purchase.</li>
      <li>You have heavily utilized the platform (e.g., more than 3 completed interviews).</li>
      <li>The issue stems from a lack of technical requirements on your end (e.g., lack of a working microphone).</li>
    </ul>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">3. How to Request a Refund</h3>
    <p>To initiate a refund, please contact our support team at skillsynth.co@gmail.com with your account email and receipt number. Approved refunds may take 5-10 business days to appear on your original payment method.</p>
  </PageLayout>
);

export const ContactUs = ({ setPhase }: { setPhase: (phase: Phase) => void }) => (
  <PageLayout title="Contact Us" setPhase={setPhase}>
    <p>We're here to help! Whether you have questions about using SkillSynth, need technical support, or want to discuss enterprise solutions, feel free to reach out.</p>

    <div className="grid md:grid-cols-2 gap-8 mt-8">
      <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 text-left">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">General Support</h3>
        <p className="text-slate-600 dark:text-slate-400 mb-4">For account issues, billing, or general queries.</p>
        <p className="mb-2">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Email: </span>
          <a href="mailto:skillsynth.co@gmail.com" className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
            skillsynth.co@gmail.com
          </a>
        </p>
        <p>
          <span className="font-semibold text-slate-700 dark:text-slate-300">Phone Support: </span>
          <span className="text-indigo-600 dark:text-indigo-400 font-semibold">+91 98765 43210</span>
        </p>
      </div>

      <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 text-left">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Business & Enterprise</h3>
        <p className="text-slate-600 dark:text-slate-400 mb-4">For institutional usage and volume licenses.</p>
        <p className="mb-2">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Email: </span>
          <a href="mailto:skillsynth.co@gmail.com" className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
            skillsynth.co@gmail.com
          </a>
        </p>
        <p>
          <span className="font-semibold text-slate-700 dark:text-slate-300">Support Hours: </span>
          <span className="text-slate-600 dark:text-slate-400 font-medium">9:00 AM - 6:00 PM IST</span>
        </p>
      </div>
    </div>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">Registered Business Office Address</h3>
    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
      <strong>SkillSynth Technologies Private Limited</strong><br />
      404, Tech Park Innovation Tower,<br />
      Outer Ring Road, Bellandur,<br />
      Bengaluru, Karnataka - 560103<br />
      India
    </p>

    <p className="mt-8 text-sm text-slate-500">
      Business Hours: Monday - Friday, 9:00 AM - 6:00 PM IST. <br/>
      We aim to respond to all email inquiries within 24 hours.
    </p>
  </PageLayout>
);

export const ShippingPolicy = ({ setPhase }: { setPhase: (phase: Phase) => void }) => (
  <PageLayout title="Shipping and Delivery Policy" setPhase={setPhase}>
    <p>Last updated: June 15, 2026</p>
    <p>This Shipping & Delivery Policy describes how digital access, products, and services purchased on the SkillSynth platform are delivered to users.</p>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">1. Digital-Only Services</h3>
    <p>SkillSynth is a Software-as-a-Service (SaaS) platform providing AI-powered interview prep tools, mock drills, and dynamic reporting. <strong>No physical products, items, or software media are shipped or delivered.</strong></p>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">2. Access and Delivery Timeline</h3>
    <p>Upon successful completion of payment processing through our secure integrated payment gateways, access to the selected premium plan is provisioned automatically:</p>
    <ul className="list-disc pl-6 space-y-2">
      <li><strong>Immediate Delivery:</strong> Your premium features, interview sessions, and reports are unlocked and accessible on your account immediately.</li>
      <li><strong>Processing Buffer:</strong> In rare cases where verification checks or processing delays occur, access will be successfully provisioned within a maximum of <strong>24 hours</strong> from the time of purchase.</li>
    </ul>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">3. Delivery Confirmation</h3>
    <p>Upon a successful purchase, you will receive:</p>
    <ul className="list-disc pl-6 space-y-2">
      <li>An instant on-screen success confirmation and access update.</li>
      <li>A payment receipt sent via email to your registered account email address.</li>
    </ul>

    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-8 mb-4">4. Delivery Failure and Issues</h3>
    <p>If you face any issues accessing your premium features after a successful transaction, please contact our support desk immediately at <a href="mailto:skillsynth.co@gmail.com" className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">skillsynth.co@gmail.com</a> or phone support at +91 98765 43210. We will resolve and provision your subscription manually within 12 hours.</p>
  </PageLayout>
);

