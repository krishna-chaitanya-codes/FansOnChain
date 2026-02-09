'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, FileText, Shield, ClipboardCheck, FileX, Server, Search, Building2, Globe, MapPin, Briefcase } from 'lucide-react';

export default function USC2257Page() {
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
            <div className="p-3 rounded-xl bg-gradient-to-br from-pink-500/20 to-purple-500/20 border border-pink-500/30">
              <FileText className="w-8 h-8 text-pink-400" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2 text-white">
                18 U.S.C. §2257 RECORD-KEEPING COMPLIANCE STATEMENT
              </h1>
              <p className="text-[#E6D9F5] text-sm md:text-base">(Voluntary Disclosure)</p>
            </div>
          </div>

          <div className="prose prose-invert prose-lg max-w-none space-y-6 text-[#E6D9F5] leading-relaxed">
            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <FileText className="w-6 h-6 text-pink-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">Introduction</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Although Fans On Chain Ltd, a company incorporated in England and Wales, is not based in the United States, the Company voluntarily complies with the record-keeping and age verification requirements of 18 U.S.C. §§ 2257, 2257A and 28 C.F.R. Part 75 ("Section 2257"), to the extent applicable and permissible under English law.
              </p>
              <p className="text-[#E6D9F5]">
                This disclosure is provided in good faith for transparency and informational purposes.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Shield className="w-6 h-6 text-green-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">Compliance With Age Verification Requirements</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                All individuals (including models, performers, creators, or other persons) who appear in any visual depiction of actual or simulated sexually explicit conduct made available on the Fans On Chain platform were at least eighteen (18) years of age at the time such content was created.
              </p>
              <p className="mb-4 text-[#E6D9F5]">
                Age and identity verification is required for all Creators and Content Collaborators prior to uploading or monetising content, in accordance with the Company's:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>Terms of Service</li>
                <li>Acceptable Use Policy</li>
                <li>Privacy Policy</li>
                <li>Verification and onboarding procedures</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <ClipboardCheck className="w-6 h-6 text-blue-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">Record-Keeping Responsibility</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Fans On Chain Ltd does not act as the primary producer (as defined in 28 C.F.R. §75.1(c)) of user-generated content uploaded to the platform.
              </p>
              <p className="mb-4 text-[#E6D9F5]">Accordingly:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>Each Creator is solely responsible for maintaining all records required under Section 2257 for content they produce or upload.</li>
                <li>Such records must be maintained by the appropriate Records Custodian designated by the Creator.</li>
                <li>Creators must ensure records are accurate, complete, and available for lawful inspection if required.</li>
              </ul>
              <p className="mt-4 text-[#E6D9F5]">
                Failure to comply with record-keeping obligations may result in content removal, account suspension, or termination.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <FileX className="w-6 h-6 text-yellow-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">Exempt Content</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Content appearing on the platform may be exempt from the provisions of Section 2257 where:
              </p>
              <ol className="list-decimal list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>It does not depict conduct listed in 18 U.S.C. §2256(2)(A)(i)–(v);</li>
                <li>It does not depict conduct listed in 18 U.S.C. §2257A produced after March 19, 2009;</li>
                <li>It was created prior to July 3, 1995; or</li>
                <li>Fans On Chain Ltd is not considered a "producer" with respect to such content.</li>
              </ol>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Server className="w-6 h-6 text-purple-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">Platform Role Disclaimer</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">Fans On Chain Ltd:</p>
              <ul className="list-disc list-inside space-y-2 ml-4 text-[#E6D9F5]">
                <li>operates solely as a hosting and distribution platform for user-generated content;</li>
                <li>does not create, direct, or stage content;</li>
                <li>does not maintain original Section 2257 records for creator-produced content;</li>
                <li>relies on creator warranties and verification processes to enforce compliance.</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4 mt-8">
                <Search className="w-6 h-6 text-cyan-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">Inspection of Records</h2>
              </div>
              <p className="mb-4 text-[#E6D9F5]">
                Any records required to be maintained under Section 2257 must be maintained by the relevant Creator or their designated Records Custodian, not by Fans On Chain Ltd.
              </p>
              <p className="text-[#E6D9F5]">
                Fans On Chain Ltd does not hold primary 2257 records for user-generated content.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-6 mt-8">
                <Building2 className="w-6 h-6 text-pink-400 flex-shrink-0" />
                <h2 className="text-2xl font-semibold text-white">Company Information</h2>
              </div>
              <div className="bg-white/10 rounded-xl p-6 md:p-8 border border-white/20 backdrop-blur-sm shadow-lg">
                <div className="space-y-4">
                  <div className="flex items-start gap-4 pb-4 border-b border-white/10">
                    <div className="p-2 rounded-lg bg-pink-500/20 border border-pink-500/30">
                      <Briefcase className="w-5 h-5 text-pink-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-white/70 mb-1">Platform Name</p>
                      <p className="text-[#E6D9F5] font-medium">Fans On Chain</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 pb-4 border-b border-white/10">
                    <div className="p-2 rounded-lg bg-purple-500/20 border border-purple-500/30">
                      <Building2 className="w-5 h-5 text-purple-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-white/70 mb-1">Legal Entity</p>
                      <p className="text-[#E6D9F5] font-medium">Fans On Chain Ltd</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 pb-4 border-b border-white/10">
                    <div className="p-2 rounded-lg bg-blue-500/20 border border-blue-500/30">
                      <Globe className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-white/70 mb-1">Jurisdiction</p>
                      <p className="text-[#E6D9F5] font-medium">England and Wales</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="p-2 rounded-lg bg-cyan-500/20 border border-cyan-500/30">
                      <MapPin className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-white/70 mb-2">Registered Office</p>
                      <p className="text-[#E6D9F5] font-medium leading-relaxed">
                        1 Allied Business Centre<br />
                        Coldharbour Lane<br />
                        Harpenden<br />
                        England<br />
                        AL5 4UT
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

        </div>
      </div>
    </div>
  );
}

