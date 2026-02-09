'use client';

import { FileText, Scale, Shield, Users, AlertCircle, CheckCircle, Lock, Globe, Mail } from 'lucide-react';

export default function EULAPage() {

  return (
    <div className="min-h-screen relative overflow-hidden" style={{
      background: 'linear-gradient(135deg, hsl(222, 47%, 11%) 0%, hsl(271, 45%, 15%) 25%, hsl(256, 45%, 12%) 50%, hsl(271, 45%, 15%) 75%, hsl(222, 47%, 11%) 100%)'
    }}>
      {/* Grid Pattern Background */}
      <div className="fixed inset-0 z-0 opacity-30" style={{
        backgroundImage: `
          linear-gradient(to right, rgba(200, 200, 200, 0.15) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(200, 200, 200, 0.15) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px'
      }} />
      
      {/* Floating Dots */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[15%] left-[10%] w-2 h-2 rounded-full bg-cyan-400 opacity-60" />
        <div className="absolute top-[25%] right-[15%] w-1.5 h-1.5 rounded-full bg-pink-500 opacity-50" />
        <div className="absolute top-[45%] left-[20%] w-2 h-2 rounded-full bg-purple-500 opacity-60" />
        <div className="absolute top-[60%] right-[25%] w-1.5 h-1.5 rounded-full bg-cyan-400 opacity-50" />
        <div className="absolute top-[75%] left-[15%] w-2 h-2 rounded-full bg-pink-500 opacity-60" />
        <div className="absolute top-[85%] right-[10%] w-1.5 h-1.5 rounded-full bg-purple-500 opacity-50" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-6 py-12 md:py-16">
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-8 md:p-12 shadow-2xl">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-xl bg-gradient-to-br from-pink-500/20 to-purple-500/20 border border-pink-500/30">
              <FileText className="w-8 h-8 text-pink-400" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2 text-white">
                END USER LICENSE AGREEMENT (EULA)
              </h1>
              <p className="text-[#E6D9F5] text-sm md:text-base">Fans On Chain Platform</p>
            </div>
          </div>

          <div className="prose prose-invert prose-lg max-w-none space-y-6 text-[#E6D9F5] leading-relaxed">
            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <FileText className="w-6 h-6 text-pink-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">1. Acceptance of Terms</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                By accessing or using the Fans On Chain platform ("Platform", "Service", "we", "us", or "our"), you agree to be bound by this End User License Agreement ("EULA"). If you do not agree to these terms, you must not access or use the Platform.
              </p>
              <p className="text-[#E6D9F5]">
                This EULA is a legally binding agreement between you ("User", "you", or "your") and Fans On Chain Limited ("Company", "we", "us", or "our"). By creating an account, accessing content, or using any features of the Platform, you acknowledge that you have read, understood, and agree to be bound by this EULA.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Shield className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">2. Age Requirement and Eligibility</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                You must be at least 18 years of age to use this Platform. By accessing or using the Platform, you represent and warrant that:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>You are at least 18 years of age and have the legal capacity to enter into this agreement.</li>
                <li>You are not prohibited from using the Platform under the laws of your jurisdiction.</li>
                <li>You will comply with all applicable laws and regulations in your use of the Platform.</li>
                <li>All information you provide is accurate, current, and complete.</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">
                The Platform requires age and identity verification for all users. By creating an account, you consent to such verification processes.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Users className="w-6 h-6 text-blue-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">3. Account Registration and Security</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                To access certain features of the Platform, you must create an account. You agree to:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>Provide accurate, current, and complete information during registration.</li>
                <li>Maintain and promptly update your account information.</li>
                <li>Maintain the security and confidentiality of your account credentials.</li>
                <li>Accept responsibility for all activities that occur under your account.</li>
                <li>Notify us immediately of any unauthorized use of your account.</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">
                You may not create multiple accounts or share your account with others. Each user is limited to one account unless otherwise authorized by us.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Lock className="w-6 h-6 text-purple-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">4. Payment Terms and Subscriptions</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                The Platform operates on a subscription and pay-per-content model. By purchasing subscriptions or content, you agree to:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>Pay all fees and charges associated with your account in accordance with the pricing displayed on the Platform.</li>
                <li>Authorize the Company to charge your payment method for all purchases.</li>
                <li>Understand that subscription fees are billed in advance and are non-refundable except as required by law.</li>
                <li>Accept that prices may change, but changes will not affect subscriptions already purchased.</li>
                <li>Recognize that all transactions are final unless otherwise stated or required by law.</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">
                The Platform supports cryptocurrency and traditional payment methods. You are responsible for ensuring you have sufficient funds or authorization for all transactions.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <AlertCircle className="w-6 h-6 text-yellow-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">5. Content and Intellectual Property</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                All content available on the Platform, including but not limited to text, images, videos, graphics, and software, is protected by copyright, trademark, and other intellectual property laws.
              </p>
              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">User-Generated Content</h3>
                <p className="text-[#E6D9F5] mb-2">
                  Content creators retain ownership of their original content. By uploading content to the Platform, creators grant the Company a limited, non-exclusive, worldwide license to host, display, and distribute such content on the Platform.
                </p>
              </div>
              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">Platform Content</h3>
                <p className="text-[#E6D9F5] mb-2">
                  You may not copy, reproduce, distribute, transmit, display, perform, or create derivative works from any Platform content without express written permission from the Company or the content owner.
                </p>
              </div>
              <p className="text-[#E6D9F5]">
                Unauthorized distribution, sharing, or downloading of content may result in immediate account termination and legal action.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Scale className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">6. Acceptable Use Policy</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">You agree not to:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>Violate any applicable laws or regulations.</li>
                <li>Infringe upon the rights of others, including intellectual property rights.</li>
                <li>Harass, threaten, or harm other users or third parties.</li>
                <li>Upload or share content that is illegal, harmful, or violates Platform policies.</li>
                <li>Attempt to circumvent security measures or access restricted areas of the Platform.</li>
                <li>Use automated systems to access the Platform without authorization.</li>
                <li>Interfere with or disrupt the Platform's operations or servers.</li>
                <li>Impersonate any person or entity or misrepresent your affiliation with any person or entity.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <CheckCircle className="w-6 h-6 text-cyan-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">7. Privacy and Data Protection</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Your privacy is important to us. Our collection, use, and protection of your personal information is governed by our Privacy Policy, which is incorporated into this EULA by reference.
              </p>
              <p className="text-[#E6D9F5]">
                By using the Platform, you consent to the collection and use of your information as described in our Privacy Policy. This includes, but is not limited to, age verification, identity verification, and payment processing data.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <AlertCircle className="w-6 h-6 text-orange-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">8. Disclaimers and Limitation of Liability</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                THE PLATFORM IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED. TO THE FULLEST EXTENT PERMITTED BY LAW, THE COMPANY DISCLAIMS ALL WARRANTIES, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
              </p>
              <p className="mb-4 text-[#E6D9F5]">
                The Company does not warrant that the Platform will be uninterrupted, secure, or error-free, or that defects will be corrected. The Company is not responsible for content uploaded by users or for any interactions between users.
              </p>
              <p className="text-[#E6D9F5]">
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, THE COMPANY SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES, WHETHER INCURRED DIRECTLY OR INDIRECTLY, OR ANY LOSS OF DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Scale className="w-6 h-6 text-purple-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">9. Termination</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                The Company reserves the right to suspend or terminate your account and access to the Platform at any time, with or without cause, and with or without notice, for any reason, including but not limited to:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>Violation of this EULA or any Platform policies.</li>
                <li>Fraudulent, illegal, or harmful activity.</li>
                <li>Failure to pay required fees.</li>
                <li>At the Company's sole discretion.</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">
                Upon termination, your right to use the Platform will immediately cease. The Company may delete your account and any associated data, subject to applicable laws and our data retention policies.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Globe className="w-6 h-6 text-blue-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">10. Governing Law and Dispute Resolution</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                This EULA shall be governed by and construed in accordance with the laws of England and Wales, without regard to its conflict of law provisions.
              </p>
              <p className="text-[#E6D9F5]">
                Any disputes arising out of or relating to this EULA or the Platform shall be subject to the exclusive jurisdiction of the courts of England and Wales, except where prohibited by law.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Mail className="w-6 h-6 text-pink-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">11. Contact Information</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                If you have any questions about this EULA, please contact us at:
              </p>
              <div className="bg-white/10 rounded-lg p-4 border border-white/20 backdrop-blur-sm mt-4">
                <p className="text-white font-semibold mb-2">Fans On Chain Limited</p>
                <p className="text-[#E6D9F5] text-sm mb-1">Email: legal@fansonchain.com</p>
                <p className="text-[#E6D9F5] text-sm">Registered Office: 1 Allied Business Centre, Coldharbour Lane, Harpenden, England, AL5 4UT</p>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <FileText className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">12. Modifications to EULA</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                The Company reserves the right to modify this EULA at any time. Material changes will be communicated to users via email or through notices on the Platform.
              </p>
              <p className="text-[#E6D9F5]">
                Your continued use of the Platform after such modifications constitutes acceptance of the updated EULA. If you do not agree to the modifications, you must stop using the Platform and may terminate your account.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

