"use client";

import { ERC8010_MAGIC } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useTranslation } from "@/lib/i18n/hooks";

export default function ExplainPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight mb-4">
        {t.explain.title}
      </h1>
      <p className="text-lg text-zinc-500 dark:text-zinc-400 mb-10">
        {t.explain.subtitle}
      </p>

      {/* Wrapper Format */}
      <section className="mb-12">
        <h2 className="text-xl font-semibold mb-4">{t.explain.formatTitle}</h2>
        <Card className="bg-zinc-50 dark:bg-zinc-900 overflow-x-auto">
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Badge className="mt-0.5 shrink-0 bg-blue-500">1</Badge>
                <div>
                  <p className="font-medium text-blue-600 dark:text-blue-400">
                    {t.explain.innerSigTitle}
                  </p>
                  <p className="text-sm text-zinc-500">
                    {t.explain.innerSigDesc}
                  </p>
                </div>
              </div>
              <div className="text-zinc-400 text-center">+</div>
              <div className="flex items-start gap-3">
                <Badge className="mt-0.5 shrink-0 bg-amber-500">2</Badge>
                <div>
                  <p className="font-medium text-amber-600 dark:text-amber-400">
                    {t.explain.contextTitle}
                  </p>
                  <p className="text-sm text-zinc-500">
                    {t.explain.contextDesc}
                  </p>
                  <ul className="list-disc list-inside text-sm text-zinc-500 mt-1 space-y-1">
                    <li>
                      <strong>{t.explain.contextItem1}</strong>
                    </li>
                    <li>
                      <strong>{t.explain.contextItem2}</strong>
                    </li>
                    <li>
                      <strong>{t.explain.contextItem3}</strong>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="text-zinc-400 text-center">+</div>
              <div className="flex items-start gap-3">
                <Badge className="mt-0.5 shrink-0 bg-purple-500">3</Badge>
                <div>
                  <p className="font-medium text-purple-600 dark:text-purple-400">
                    {t.explain.lengthTitle}
                  </p>
                  <p className="text-sm text-zinc-500">
                    {t.explain.lengthDesc}
                  </p>
                </div>
              </div>
              <div className="text-zinc-400 text-center">+</div>
              <div className="flex items-start gap-3">
                <Badge className="mt-0.5 shrink-0 bg-red-500">4</Badge>
                <div>
                  <p className="font-medium text-red-600 dark:text-red-400">
                    {t.explain.magicTitle}
                  </p>
                  <p className="text-sm text-zinc-500">{t.explain.magicDesc}</p>
                  <code className="block mt-1 text-xs bg-zinc-100 dark:bg-zinc-800 p-2 rounded break-all">
                    {ERC8010_MAGIC}
                  </code>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Separator className="mb-12" />

      {/* Verification Flow */}
      <section className="mb-12">
        <h2 className="text-xl font-semibold mb-4">{t.explain.verificationTitle}</h2>
        <Card>
          <CardContent className="p-6">
            <pre className="text-sm leading-relaxed overflow-x-auto font-mono">
              <code>{`if (!isErc8010Signature(signature)) {
  return verifyStandard(account, digest, signature)
}

const { authorization, signature: inner, address, data } =
  parseErc8010Signature(signature)

if (code(account) === concat(0xef0100, authorization.address)) {
  return account.isValidSignature(digest, inner) === 0x1626ba7e
}

if (!verifyAuthorization(account, authorization)) return false

return simulate({
  authorizationList: [authorization],
  calls: [
    ...(data ? [call(address, data)] : []),
    account.isValidSignature(digest, inner)
  ]
}).lastResult === 0x1626ba7e`}</code>
            </pre>
          </CardContent>
        </Card>
      </section>

      <Separator className="mb-12" />

      {/* EIP Relationships */}
      <section className="mb-12">
        <h2 className="text-xl font-semibold mb-4">{t.explain.standardsTitle}</h2>
        <Accordion className="w-full">
          <AccordionItem value="eip7702">
            <AccordionTrigger>{t.explain.eip7702Title}</AccordionTrigger>
            <AccordionContent className="text-sm text-zinc-500 space-y-2">
              <p>
                {t.explain.eip7702Content1}
              </p>
              <p>
                {t.explain.eip7702Content2}
              </p>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="erc1271">
            <AccordionTrigger>
              {t.explain.erc1271Title}
            </AccordionTrigger>
            <AccordionContent className="text-sm text-zinc-500 space-y-2">
              <p>
                {t.explain.erc1271Content1}
              </p>
              <p>
                {t.explain.erc1271Content2}
              </p>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="erc6492">
            <AccordionTrigger>
              {t.explain.erc6492Title}
            </AccordionTrigger>
            <AccordionContent className="text-sm text-zinc-500 space-y-2">
              <p>
                {t.explain.erc6492Content1}
              </p>
              <p>
                {t.explain.erc6492Content2}
              </p>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="viem">
            <AccordionTrigger>
              {t.explain.viemTitle}
            </AccordionTrigger>
            <AccordionContent className="text-sm text-zinc-500 space-y-2">
              <p>
                {t.explain.viemContent}
              </p>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>
    </div>
  );
}
