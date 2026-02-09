'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, MessageSquare, FileText, AlertCircle, XCircle, Building2, BookOpen, Mail, Eye, CheckCircle, AlertTriangle, Globe, Scale, Shield, Phone } from 'lucide-react';

export default function ComplaintsPolicyPage() {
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
            <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500/20 to-red-500/20 border border-orange-500/30">
              <MessageSquare className="w-8 h-8 text-orange-400" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2 text-white">
                COMPLAINTS POLICY
              </h1>
              <p className="text-[#E6D9F5] text-sm md:text-base">FOC</p>
            </div>
          </div>

          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 mb-8">
            <p className="text-yellow-200 font-semibold text-sm">
              BY USING THE PLATFORM, YOU AGREE TO THIS POLICY. PLEASE READ IT CAREFULLY.
            </p>
          </div>

          <div className="prose prose-invert prose-lg max-w-none space-y-6 text-[#E6D9F5] leading-relaxed">
            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <FileText className="w-6 h-6 text-pink-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">1. INTRODUCTION</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                This Complaints Policy forms part of your legally binding agreement with Fans On Chain Ltd ("FansOnChain", "FOC", "we", "us", "our").
              </p>
              <p className="mb-4 text-[#E6D9F5]">It explains:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-4">
                <li>what types of complaints we will review under this Policy;</li>
                <li>how complaints must be submitted;</li>
                <li>how we assess and respond to complaints; and</li>
                <li>the limits of this complaints process.</li>
              </ul>
              <div className="bg-white/5 rounded-lg p-4 border border-white/10 mt-4">
                <p className="text-white font-semibold mb-2">Important points</p>
                <ul className="list-disc list-inside space-y-1 ml-4 text-[#E6D9F5] text-sm">
                  <li>By submitting a complaint, you confirm that the information you provide is accurate, complete, and submitted in good faith.</li>
                  <li>Submission of a complaint does not guarantee removal of Content or action against a User.</li>
                  <li>This Policy does not replace our Appeals Policy, Copyright / Takedown Policy, or Terms of Use.</li>
                </ul>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <AlertCircle className="w-6 h-6 text-blue-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">2. SCOPE OF THIS POLICY</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">This Policy applies only to complaints relating to:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>how FansOnChain enforces its Terms of Use, Acceptable Use Policy, or related platform rules;</li>
                <li>Content on the Platform that may be illegal or in material breach of the Terms of Use;</li>
                <li>FansOnChain's compliance with applicable laws or regulatory obligations.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <XCircle className="w-6 h-6 text-red-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">3. WHAT THIS POLICY DOES NOT COVER</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                The following matters are expressly excluded from this Complaints Policy and must be handled through other processes:
              </p>
              
              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">3.1 Content moderation decisions</h3>
                <p className="mb-2 text-[#E6D9F5]">Complaints about:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>removal or restriction of Content;</li>
                  <li>suspension, limitation, or termination of an account; or</li>
                  <li>issuance of warnings or enforcement actions</li>
                </ul>
                <p className="mt-2 text-[#E6D9F5]">must be submitted via the Appeals Policy.</p>
              </div>

              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">3.2 Copyright and IP complaints</h3>
                <p className="text-[#E6D9F5]">
                  Complaints regarding alleged copyright infringement or intellectual property violations are governed exclusively by our Copyright / Takedown Policy.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-white mb-3">3.3 Creator–Fan disputes</h3>
                <p className="mb-2 text-[#E6D9F5]">FansOnChain does not adjudicate disputes between Fans and Creators regarding:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>quality of Content;</li>
                  <li>fulfilment expectations;</li>
                  <li>refunds (except where required by law); or</li>
                  <li>interpersonal disagreements.</li>
                </ul>
                <p className="mt-2 text-[#E6D9F5]">These are governed by the Contract Between Fan and Creator.</p>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Building2 className="w-6 h-6 text-purple-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">4. WHO WE ARE</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">FansOnChain is operated by:</p>
              <div className="bg-white/10 rounded-lg p-6 border border-white/20 backdrop-blur-sm">
                <p className="text-white font-semibold mb-2">Legal name:</p>
                <p className="text-[#E6D9F5] mb-4">Fans On Chain Ltd</p>
                <p className="text-white font-semibold mb-2">Company number:</p>
                <p className="text-[#E6D9F5] mb-4">16838958</p>
                <p className="text-white font-semibold mb-2">Registered office:</p>
                <p className="text-[#E6D9F5] leading-relaxed mb-4">
                  1 Allied Business Centre<br />
                  Coldharbour Lane<br />
                  Harpenden<br />
                  England<br />
                  AL5 4UT
                </p>
                {/* <p className="text-white font-semibold mb-2">Contact email:</p> */}
                <a href="mailto:support@fansonchain.com" className="text-pink-400 hover:text-pink-300 transition-colors">
                  {/* support@fansonchain.com */}
                </a>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <BookOpen className="w-6 h-6 text-blue-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">5. INTERPRETATION</h2>
              </div>
              <p className="text-[#E6D9F5]">
                Unless otherwise defined in this Policy, capitalised terms have the meanings given to them in the FansOnChain Terms of Use.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Mail className="w-6 h-6 text-cyan-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">6. HOW TO SUBMIT A COMPLAINT</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">You may submit a complaint using one of the following methods:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-6">
                <li>Email: <a href="mailto:support@fansonchain.com" className="text-pink-400 hover:text-pink-300 transition-colors">
                  {/* support@fansonchain.com */}
                  </a></li>
                <li>In-platform reporting tools, where available</li>
                <li>Written correspondence to our registered office address</li>
              </ul>
              
              <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                <p className="text-white font-semibold mb-3">Required information</p>
                <p className="mb-3 text-[#E6D9F5]">To allow proper review, complaints must include:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>a clear description of the issue;</li>
                  <li>relevant usernames, Content identifiers, or URLs;</li>
                  <li>supporting evidence or context where available; and</li>
                  <li>confirmation of whether you wish to receive outcome updates.</li>
                </ul>
                <p className="mt-3 text-[#E6D9F5] text-sm">
                  Complaints that are incomplete, vague, or misleading may be rejected or closed without action.
                </p>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Eye className="w-6 h-6 text-purple-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">7. HOW WE REVIEW COMPLAINTS</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">When reviewing a complaint, we may:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-6">
                <li>assess the information and evidence provided;</li>
                <li>request additional information from you or third parties;</li>
                <li>use automated tools, classifiers, or internal review systems;</li>
                <li>assess compliance against our Terms, policies, and applicable law.</li>
              </ul>
              
              <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                <p className="text-white font-semibold mb-3">Timeframes</p>
                <p className="text-[#E6D9F5]">
                  We aim to review and action complaints within <strong className="text-white">24-48 hours</strong>, but complex, high-risk, or regulatory matters may require additional time.
                </p>
                <p className="mt-2 text-[#E6D9F5] text-sm">
                  No response time is guaranteed.
                </p>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">8. POSSIBLE OUTCOMES</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">Following review, we may:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-4">
                <li>take enforcement action (including Content removal or account action);</li>
                <li>determine that no breach has occurred and take no action;</li>
                <li>escalate the matter for further internal or legal review.</li>
              </ul>
              <p className="mb-4 text-[#E6D9F5]">
                We may notify you of the outcome at our discretion.
              </p>
              <p className="mb-4 text-[#E6D9F5]">We do not disclose:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>the identity of complainants; or</li>
                <li>the content of complaints</li>
              </ul>
              <p className="mt-2 text-[#E6D9F5]">
                to reported Users, except where strictly required by law or necessary to process an appeal.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">9. BAD-FAITH OR ABUSIVE COMPLAINTS</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5] font-semibold">
                We do not tolerate abuse of the complaints process.
              </p>
              <p className="mb-4 text-[#E6D9F5]">This includes complaints that are:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-4">
                <li>knowingly false or misleading;</li>
                <li>submitted for harassment, retaliation, or intimidation;</li>
                <li>repetitive, vexatious, or coordinated to cause harm.</li>
              </ul>
              <p className="mb-4 text-[#E6D9F5]">If you are a User and submit complaints in bad faith, we may:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>restrict your ability to submit complaints;</li>
                <li>suspend or terminate your account; and/or</li>
                <li>take further enforcement action under the Terms of Use.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Globe className="w-6 h-6 text-indigo-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">10. REGULATORY & JURISDICTIONAL RIGHTS</h2>
              </div>
              
              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">10.1 United Kingdom</h3>
                <p className="mb-2 text-[#E6D9F5]">UK Users may have rights under:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>the Online Safety Act 2023; and</li>
                  <li>applicable consumer protection laws.</li>
                </ul>
                <p className="mt-2 text-[#E6D9F5]">
                  Where required by law, Users may bring breach of contract claims where we fail to apply our Terms correctly.
                </p>
              </div>

              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">10.2 European Union / EEA</h3>
                <p className="mb-2 text-[#E6D9F5]">EU/EEA Users may have rights under:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>the Digital Services Act (DSA).</li>
                </ul>
                <p className="mt-2 text-[#E6D9F5]">
                  Where applicable, Users may complain to the Digital Services Coordinator in their country of residence.
                </p>
                <p className="mt-2 text-[#E6D9F5]">
                  FansOnChain does not waive any mandatory legal rights but does not accept jurisdiction or mediation obligations beyond those required by law.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-white mb-3">10.3 Australia</h3>
                <p className="text-[#E6D9F5]">
                  Users resident in Australia may contact the eSafety Commissioner to report concerns relating to online safety.
                </p>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Scale className="w-6 h-6 text-blue-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">11. MEDIATION & DISPUTE RESOLUTION</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Submission of a complaint under this Policy does not prevent you from pursuing other lawful remedies.
              </p>
              <p className="mb-4 text-[#E6D9F5]">However:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>FansOnChain is not obliged to participate in alternative dispute resolution unless legally required.</li>
                <li>Any mediation rights are governed by the Terms of Use and applicable law.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Shield className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">12. NO WAIVER OF RIGHTS</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">Nothing in this Policy:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>limits FansOnChain's enforcement rights;</li>
                <li>creates additional obligations beyond applicable law; or</li>
                <li>alters liability, jurisdiction, or governing law provisions set out in the Terms of Use.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Phone className="w-6 h-6 text-pink-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">13. CONTACT</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">For complaints under this Policy:</p>
              <div className="bg-white/10 rounded-lg p-4 border border-white/20 backdrop-blur-sm">
                <a href="mailto:support@fansonchain.com" className="text-pink-400 hover:text-pink-300 transition-colors text-lg font-medium">
                  {/* support@fansonchain.com */}
                </a>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

