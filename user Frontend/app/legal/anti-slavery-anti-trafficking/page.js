'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, Shield, FileText, AlertTriangle, Users, ClipboardList, Eye, Users2, Scale, Mail, TrendingUp, CheckCircle } from 'lucide-react';

export default function AntiSlaveryPage() {
  const router = useRouter();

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

      {/* Fixed Back Button */}
      <button
        onClick={() => router.back()}
        className="fixed left-4 md:left-6 top-4 md:top-6 z-50 inline-flex items-center gap-2 text-pink-400 hover:text-pink-300 transition-colors bg-black/30 backdrop-blur-xl border border-white/20 rounded-full px-4 py-2.5 shadow-lg hover:bg-black/40 group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span className="hidden sm:inline">Back</span>
      </button>

      <div className="relative z-10 max-w-4xl mx-auto px-6 py-12 md:py-16">
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-8 md:p-12 shadow-2xl">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-xl bg-gradient-to-br from-red-500/20 to-orange-500/20 border border-red-500/30">
              <Shield className="w-8 h-8 text-red-400" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2 text-white">
                ANTI-SLAVERY AND ANTI-TRAFFICKING STATEMENT
              </h1>
            </div>
          </div>

          <div className="prose prose-invert prose-lg max-w-none space-y-6 text-[#E6D9F5] leading-relaxed">
            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <FileText className="w-6 h-6 text-pink-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">1. Introduction</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Fans On Chain Limited (the "Company", "we", "us", or "our") is committed to preventing modern slavery and human trafficking in all its forms.
              </p>
              <p className="mb-4 text-[#E6D9F5]">
                This Anti-Slavery and Anti-Trafficking Statement is made pursuant to the UK Modern Slavery Act 2015 and reflects our values, policies, and actions to identify, mitigate, and prevent modern slavery and human trafficking within:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>our business operations;</li>
                <li>our digital platform;</li>
                <li>our partnerships and supply chain.</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">
                This Statement applies to all directors, officers, employees, contractors, creators, suppliers, and third-party service providers engaged by or through the Company.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Shield className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">2. Our Commitment</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5] font-semibold">
                We have zero tolerance for modern slavery or human trafficking.
              </p>
              <p className="mb-4 text-[#E6D9F5]">
                Modern slavery is a serious crime and a violation of fundamental human rights. It includes slavery, servitude, forced or compulsory labour, and human trafficking, all of which involve the exploitation of individuals through coercion, deception, or abuse of power.
              </p>
              <p className="mb-4 text-[#E6D9F5]">We are committed to:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>operating ethically and with integrity;</li>
                <li>implementing effective systems and controls to mitigate slavery and trafficking risks;</li>
                <li>safeguarding individuals who use or interact with our platform;</li>
                <li>cooperating with law enforcement and relevant authorities where required.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Users className="w-6 h-6 text-blue-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">3. Our Business and Platform</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                The Company operates a digital platform that enables verified creators to publish and monetise content and enables users to access that content subject to our Terms of Service.
              </p>
              <p className="mb-4 text-[#E6D9F5]">
                Creators may receive earnings through supported payment methods, including third-party payment providers and, where available, crypto-linked digital wallets or cards administered by regulated third-party providers.
              </p>
              <p className="text-[#E6D9F5]">
                We recognise that digital platforms can be misused by bad actors, and we actively work to prevent exploitation, coercion, and abuse.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <ClipboardList className="w-6 h-6 text-purple-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">4. Policies and Governance</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                We maintain and enforce policies designed to combat modern slavery and human trafficking, including:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-4">
                <li>Terms of Service</li>
                <li>Acceptable Use Policy</li>
                <li>Privacy Policy</li>
                <li>Complaints Policy</li>
                <li>Appeals Policy</li>
                <li>DMCA Takedown Policy</li>
                <li>this Anti-Slavery and Anti-Trafficking Statement</li>
              </ul>
              <p className="mb-4 text-[#E6D9F5]">These policies prohibit, among other things:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>exploitation, coercion, or abuse of individuals;</li>
                <li>content involving trafficking, prostitution, escorting, or forced labour;</li>
                <li>uploading or monetising content involving any individual without lawful consent;</li>
                <li>any activity that facilitates or conceals human trafficking or exploitation.</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">
                Breaches may result in immediate account suspension or termination and referral to law enforcement.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <AlertTriangle className="w-6 h-6 text-yellow-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">5. Risk Assessment</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                We regularly assess modern slavery and trafficking risks by considering:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-6">
                <li>the nature of our platform and content;</li>
                <li>geographic risk factors;</li>
                <li>third-party service providers and contractors;</li>
                <li>evolving regulatory guidance and industry standards.</li>
              </ul>
              
              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">Direct Business Operations</h3>
                <p className="text-[#E6D9F5]">
                  The risk of modern slavery within our direct workforce is considered low, as our employees and contractors are typically skilled professionals. Where contractors or vendors operate in higher-risk jurisdictions, we apply enhanced due diligence and contractual safeguards.
                </p>
              </div>

              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">Platform-Related Risks</h3>
                <p className="text-[#E6D9F5]">
                  As with any user-generated content platform, there is a risk that users may attempt to upload exploitative or unlawful material. We address this through verification, monitoring, and reporting mechanisms.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-white mb-3">Supply Chain Risks</h3>
                <p className="text-[#E6D9F5]">
                  We use third-party providers for services such as identity verification, payment processing, moderation support, infrastructure, and compliance tooling. These relationships are assessed for ethical and legal compliance.
                </p>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Eye className="w-6 h-6 text-cyan-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">6. Risk Mitigation Measures</h2>
              </div>
              
              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">Creator Verification</h3>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>All creators must complete identity and age verification.</li>
                  <li>Payment and payout details are reviewed to ensure creators receive earnings directly.</li>
                  <li>Additional verification may be required in higher-risk cases or jurisdictions.</li>
                </ul>
              </div>

              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">Content Moderation</h3>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>Content is monitored using a combination of automated tools and trained human review.</li>
                  <li>We remove content that violates our policies or raises exploitation concerns.</li>
                  <li>Suspected trafficking or coercion indicators are escalated internally.</li>
                </ul>
              </div>

              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">Reporting and Escalation</h3>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>Users may report content or accounts via in-platform reporting tools.</li>
                  <li>Reports relating to exploitation or trafficking are prioritised.</li>
                  <li>Where appropriate, we cooperate with law enforcement and relevant organisations.</li>
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-white mb-3">Contractors and Third Parties</h3>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>Contracts include obligations to comply with applicable laws and ethical standards.</li>
                  <li>Non-compliance may result in termination of services.</li>
                </ul>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Users2 className="w-6 h-6 text-indigo-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">7. Training and Awareness</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                We promote awareness of modern slavery and human trafficking risks through:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>internal training for relevant staff;</li>
                <li>guidance for moderation and compliance teams;</li>
                <li>periodic reviews of policies and procedures.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Scale className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">8. Cooperation with Authorities</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Where we identify credible indicators of modern slavery or human trafficking, we may:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>suspend or terminate relevant accounts;</li>
                <li>preserve relevant data in accordance with law;</li>
                <li>report concerns to law enforcement or appropriate authorities.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Mail className="w-6 h-6 text-pink-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">9. Reporting Concerns</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                We encourage anyone who suspects modern slavery, human trafficking, or exploitation connected to our platform or operations to report concerns confidentially.
              </p>
              <div className="bg-white/10 rounded-lg p-4 border border-white/20 backdrop-blur-sm mt-4">
                <p className="text-white font-semibold mb-2">Email:</p>
                <a href="mailto:compliance@[yourdomain].com" className="text-pink-400 hover:text-pink-300 transition-colors break-all">
                  {/* compliance@[yourdomain].com */}
                </a>
              </div>
              <p className="mt-4 text-[#E6D9F5]">
                Reports are reviewed in good faith and handled responsibly. Retaliation against whistleblowers is strictly prohibited.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <TrendingUp className="w-6 h-6 text-blue-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">10. Continuous Improvement</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                We recognise that combating modern slavery and human trafficking requires ongoing effort.
              </p>
              <p className="mb-4 text-[#E6D9F5]">We are committed to:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>reviewing and improving our controls;</li>
                <li>monitoring regulatory developments;</li>
                <li>strengthening partnerships with trusted service providers;</li>
                <li>enhancing safeguards as risks evolve.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">11. Responsibility and Approval</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Responsibility for this Statement rests with the Company's leadership. Management at all levels is responsible for ensuring compliance with our anti-slavery commitments.
              </p>
              <p className="mb-4 text-[#E6D9F5]">
                This Statement has been approved by the Board of Fans On Chain Limited
              </p>
              <div className="bg-white/10 rounded-lg p-6 border border-white/20 backdrop-blur-sm mt-4">
                <p className="text-white font-semibold mb-6 text-sm uppercase tracking-wide">Signed:</p>
                <div className="space-y-1 mb-6">
                  <p className="text-white text-xl font-bold">Depesh</p>
                  <p className="text-[#E6D9F5] text-base">Director</p>
                </div>
                <p className="text-[#E6D9F5] text-sm border-t border-white/10 pt-4">Date: 12-01-26</p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
} 

 