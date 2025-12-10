import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Heading } from "./_components/heading";
import MarketingLayout from "./_components/layout";
import Link from "next/link";

// >>> Ditambahkan dari LandingPage <<<
import { SignInButton } from "@clerk/nextjs";
// >>> END

export default function MarketingPage() {
  const { userId } = auth();

  if (userId) {
    // Server-side redirect for authenticated users to avoid hydration mismatch
    redirect("/boards");
  }

  return (
    <MarketingLayout>
      <div className="min-h-full flex flex-col">
        <div className="flex flex-col items-center justify-center md:justify-start text-center gap-y-8 flex-1 px-6 pb-10">
          <Heading />
        </div>

        {/* Footer removed for landing page to keep it cleaner per request */}
      </div>
    </MarketingLayout>
  );
}
