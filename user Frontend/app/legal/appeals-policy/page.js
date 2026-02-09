'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, Scale, FileText, Building2, BookOpen, AlertCircle, Users, Mail, Clock, Eye, CheckCircle, XCircle, AlertTriangle, Shield, Gavel, Phone } from 'lucide-react';

export default function AppealsPolicyPage() {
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
            <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/30">
              <Scale className="w-8 h-8 text-blue-400" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2 text-white">
                APPEALS POLICY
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
                This Appeals Policy forms part of your legally binding agreement with Fans On Chain Ltd ("FansOnChain", "FOC", "we", "us", "our").
              </p>
              <p className="mb-4 text-[#E6D9F5]">It explains:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-4">
                <li>which enforcement actions may be appealed;</li>
                <li>the exclusive procedure for submitting an appeal;</li>
                <li>how appeals are reviewed and decided; and</li>
                <li>the limits of the appeals process.</li>
              </ul>
              <div className="bg-white/5 rounded-lg p-4 border border-white/10 mt-4">
                <p className="text-white font-semibold mb-2">Key points</p>
                <ul className="list-disc list-inside space-y-1 ml-4 text-[#E6D9F5] text-sm">
                  <li>Appeals must follow the procedure set out in this Policy.</li>
                  <li>Submission of an appeal does not suspend enforcement actions unless we expressly state otherwise.</li>
                  <li>We handle appeals in accordance with this Policy, the Terms of Use, and applicable law.</li>
                </ul>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Building2 className="w-6 h-6 text-purple-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">2. WHO WE ARE</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">FansOnChain is operated by:</p>
              <div className="bg-white/10 rounded-lg p-6 border border-white/20 backdrop-blur-sm">
                <p className="text-white font-semibold mb-2">Legal name:</p>
                <p className="text-[#E6D9F5] mb-4">Fans On Chain Ltd</p>
                <p className="text-white font-semibold mb-2">Company number:</p>
                <p className="text-[#E6D9F5] mb-4">16838958</p>
                <p className="text-white font-semibold mb-2">Registered office:</p>
                <p className="text-[#E6D9F5] leading-relaxed">
                  1 Allied Business Centre<br />
                  Coldharbour Lane<br />
                  Harpenden<br />
                  England<br />
                  AL5 4UT
                </p>
                {/* <p className="text-white font-semibold mb-2 mt-4">Contact:</p> */}
                <a href="mailto:support@fansonchain.com" className="text-pink-400 hover:text-pink-300 transition-colors">
                  {/* support@fansonchain.com */}
                </a>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <BookOpen className="w-6 h-6 text-blue-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">3. INTERPRETATION</h2>
              </div>
              <p className="text-[#E6D9F5]">
                Unless otherwise defined in this Policy, capitalised terms have the meanings given to them in the FansOnChain Terms of Use.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <AlertCircle className="w-6 h-6 text-yellow-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">4. WHAT CAN BE APPEALED ("DECISIONS")</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                For the purposes of this Policy, a "Decision" means any enforcement action taken by FansOnChain to:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>suspend, restrict, or terminate an account;</li>
                <li>remove, restrict, or deactivate Content;</li>
                <li>issue a final warning or enforcement notice;</li>
                <li>restrict account functionality (including livestreaming, messaging, or discovery);</li>
                <li>suspend, terminate, or restrict monetisation, including subscriptions, tips, or payouts.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Users className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">5. WHO MAY USE THIS POLICY</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">This Appeals Policy may be used by:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>FansOnChain Users (Fans or Creators) seeking review of a Decision affecting their account or Content; and</li>
                <li>Non-Users in the EU/EEA who previously submitted a complaint about allegedly illegal or non-consensual Content and who disagree with our response, where required by law.</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">No other parties may use this Policy.</p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Mail className="w-6 h-6 text-cyan-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">6. EXCLUSIVE APPEAL PROCEDURE</h2>
              </div>
              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">6.1 Mandatory appeal method</h3>
                <p className="mb-4 text-[#E6D9F5]">
                  The only way to appeal a Decision is by submitting a completed Appeal Request through the channel specified by FansOnChain (e.g. an appeal form or designated email address).
                </p>
                <p className="text-[#E6D9F5]">
                  Appeals submitted by any other method may be rejected without review.
                </p>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <FileText className="w-6 h-6 text-indigo-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">7. REQUIRED INFORMATION</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5] font-semibold">
                Only fully completed appeal submissions will be considered.
              </p>
              <p className="mb-4 text-[#E6D9F5]">Your appeal must include, where applicable:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-4">
                <li>the username and/or URL of the affected account;</li>
                <li>the URL(s) or identifier(s) of the Content subject to the Decision;</li>
                <li>clear and detailed reasons explaining why you believe the Decision was incorrect under:</li>
                <ul className="list-disc list-inside space-y-1 ml-6 mt-2">
                  <li>the Terms of Use;</li>
                  <li>the Acceptable Use Policy; and</li>
                  <li>any applicable law;</li>
                </ul>
                <li>any relevant supporting evidence or documentation.</li>
              </ul>
              <p className="mb-4 text-[#E6D9F5]">For non-Users in the EU/EEA, the appeal must also clearly state:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>why you believe the Content is illegal or non-consensual; and</li>
                <li>why you disagree with our prior determination.</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">
                Incomplete, misleading, abusive, or repetitive appeals may be dismissed.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Clock className="w-6 h-6 text-orange-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">8. TIME LIMIT FOR APPEALS</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                All appeals must be submitted within <strong className="text-white">six (6) months</strong> of the relevant Decision.
              </p>
              <p className="text-[#E6D9F5]">
                Appeals submitted outside this timeframe may be rejected as out of time.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Eye className="w-6 h-6 text-purple-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">9. REVIEW PROCESS</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">If we receive a valid and complete appeal:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>we will review relevant account data, Content, and enforcement history;</li>
                <li>we may request additional information from you or third parties;</li>
                <li>we may use automated tools, classifiers, or internal review systems; and</li>
                <li>the appeal will be reviewed by a designated Appeals Team.</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">
                Appeals are reviewed in a non-arbitrary and non-discriminatory manner, based on the information available at the time of review.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">10. APPEAL OUTCOMES</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">Following review, we may:</p>
              
              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">10.1 Grant the appeal</h3>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>The relevant Decision(s) will be reversed; and</li>
                  <li>any related enforcement actions will be lifted, where applicable.</li>
                </ul>
              </div>

              <div className="mb-4">
                <h3 className="text-xl font-semibold text-white mb-3">10.2 Grant the appeal in part</h3>
                <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                  <li>Some Decisions may be reversed while others remain in effect.</li>
                  <li>You will be notified of which actions have changed.</li>
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-white mb-3">10.3 Deny the appeal</h3>
                <p className="text-[#E6D9F5]">The original Decision(s) will remain unchanged.</p>
              </div>

              <p className="mt-4 text-[#E6D9F5]">
                We will notify you of the outcome where required or appropriate.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Shield className="w-6 h-6 text-red-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">11. NO LIABILITY</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">FansOnChain is not liable for:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>any interruption of access to your account;</li>
                <li>loss of earnings, subscriptions, followers, or visibility; or</li>
                <li>any other loss arising from a Decision,</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">
                even if an appeal is granted in whole or in part, to the fullest extent permitted by law.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <XCircle className="w-6 h-6 text-gray-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">12. NON-APPEALABLE DECISIONS</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">The following Decisions cannot be appealed:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>irreversible actions (e.g. termination of a livestream already ended);</li>
                <li>actions taken to comply with binding legal or regulatory orders;</li>
                <li>emergency removals required to prevent imminent harm;</li>
                <li>Decisions already reviewed and upheld through a completed appeal process.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">13. ABUSE OF THE APPEALS PROCESS</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5] font-semibold">
                We do not tolerate abuse of the appeals system.
              </p>
              <p className="mb-4 text-[#E6D9F5]">This includes:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-4">
                <li>knowingly false or misleading appeals;</li>
                <li>repeated appeals raising the same arguments without new evidence;</li>
                <li>abusive, threatening, or harassing submissions.</li>
              </ul>
              <p className="mb-4 text-[#E6D9F5]">Abuse of this process may result in:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>rejection of the appeal;</li>
                <li>restriction of future appeal rights; and/or</li>
                <li>further enforcement action under the Terms of Use.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Gavel className="w-6 h-6 text-blue-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">14. ADDITIONAL RIGHTS FOR EU/EEA USERS</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Where required by law, EU/EEA Users may:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5] mb-4">
                <li>submit complaints to relevant regulatory authorities; and/or</li>
                <li>seek resolution through certified out-of-court dispute settlement bodies under the EU Digital Services Act (DSA).</li>
              </ul>
              <p className="mb-4 text-[#E6D9F5]">
                FansOnChain will engage in good faith with such processes only where legally required.
              </p>
              <p className="text-[#E6D9F5]">
                We are not bound by decisions of out-of-court dispute settlement bodies unless mandated by law and may decline to engage where:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>the same Content and grounds have already been resolved; or</li>
                <li>the referral is abusive or repetitive.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Scale className="w-6 h-6 text-purple-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">15. JUDICIAL REDRESS</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Nothing in this Policy limits your right to seek judicial redress in a court of competent jurisdiction, subject to:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>the governing law and jurisdiction clauses in the Terms of Use; and</li>
                <li>applicable limitation periods.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Shield className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">16. NO WAIVER OF RIGHTS</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">Nothing in this Policy:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>waives FansOnChain's enforcement rights;</li>
                <li>creates additional obligations beyond applicable law; or</li>
                <li>alters the liability, jurisdiction, or governing law provisions in the Terms of Use.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Phone className="w-6 h-6 text-pink-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">17. CONTACT</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">For appeals under this Policy:</p>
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

