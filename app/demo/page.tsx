"use client";

import { useState, type ReactNode } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Code,
  Copy,
  ExternalLink,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Toaster } from "@/components/ui/sonner";
import { browserMode, chain, explorer, hasPayer, validatorAddress } from "@/lib/chains";
import { useTranslation } from "@/lib/i18n/hooks";
import { TRAILER_BYTES, WORD_BYTES } from "@/lib/format";
import { useDemo } from "./use-demo";

function Step({
  title,
  description,
  status,
  disabled,
  children,
}: {
  title: string;
  description: string;
  status: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Card className={disabled ? "opacity-60" : undefined}>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg">{title}</CardTitle>
          <Badge variant="secondary">{status}</Badge>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function Result({
  valid,
  title,
  children,
}: {
  valid: boolean;
  title: string;
  children?: ReactNode;
}) {
  return (
    <Alert
      variant={valid ? "default" : "destructive"}
      className={
        valid
          ? "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300"
          : ""
      }
    >
      {valid ? <CheckCircle2 /> : <XCircle />}
      <AlertTitle>{title}</AlertTitle>
      {children && <AlertDescription className="text-current">{children}</AlertDescription>}
    </Alert>
  );
}

function Signature({ label, value }: { label: string; value: string }) {
  const { t } = useTranslation();
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t.demo.toast.copied(label));
    } catch {
      toast.error(t.demo.toast.copyFailed);
    }
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-mono text-zinc-500">{label}</span>
        <Button variant="ghost" size="sm" onClick={copy}>
          <Copy /> {t.common.copy}
        </Button>
      </div>
      <code className="block rounded-lg bg-zinc-50 dark:bg-zinc-900 p-3 text-xs break-all font-mono max-h-32 overflow-y-auto">
        {value}
      </code>
    </div>
  );
}

function ByteLayout({ inner, wrapped }: { inner: string; wrapped: string }) {
  const innerSize = (inner.length - 2) / 2;
  const contextSize = (wrapped.length - inner.length) / 2 - TRAILER_BYTES;
  const sections = [
    { name: "inner", size: innerSize, color: "bg-blue-500" },
    { name: "context", size: contextSize, color: "bg-amber-500" },
    { name: "length", size: WORD_BYTES, color: "bg-purple-500" },
    { name: "MAGIC", size: WORD_BYTES, color: "bg-red-500" },
  ];
  return (
    <div className="space-y-2">
      <div className="flex h-5 rounded-lg overflow-hidden" aria-hidden>
        {sections.map(({ name, size, color }) => (
          <div key={name} className={color} style={{ flex: size }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {sections.map(({ name, size, color }) => (
          <span key={name} className="flex items-center gap-1">
            <span className={`size-3 rounded ${color}`} />
            {name} · {size} B
          </span>
        ))}
      </div>
    </div>
  );
}

function Comparison() {
  const {
    t: { demo: d, common },
  } = useTranslation();
  const paths = [
    d.ecdsaPath,
    `${d.erc8010Path} (${d.preDelegation})`,
    `${d.erc1271Path} (${d.postDelegation})`,
  ];
  const rows = [
    [d.method, d.ecdsaMethod, d.erc8010Method, d.erc1271Method],
    [d.onChain, d.ecdsaOnChain, d.erc8010OnChain, d.erc1271OnChain],
    [d.verifies, d.ecdsaVerifies, d.erc8010Verifies, d.erc1271Verifies],
    [d.result, common.valid, common.valid, common.valid],
  ];
  return (
    <div className="rounded-lg border overflow-hidden text-sm">
      <div className="divide-y md:hidden">
        {paths.map((path, index) => (
          <section key={path} className="space-y-2 p-3">
            <h3 className="font-semibold">{path}</h3>
            <dl className="space-y-1.5 text-xs">
              {rows.map(([heading, ...values]) => (
                <div key={heading} className="grid grid-cols-[30%_1fr] gap-2 last:text-green-600">
                  <dt className="font-medium">{heading}</dt>
                  <dd className="wrap-anywhere">{values[index]}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <table className="hidden w-full text-left md:table [&_th]:p-3 [&_td]:p-3">
        <thead className="bg-zinc-50 dark:bg-zinc-900">
          <tr>
            <th scope="col">{d.aspect}</th>
            {paths.map((path) => (
              <th key={path} scope="col">
                {path}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([heading, ...values]) => (
            <tr key={heading} className="border-t last:text-green-600">
              <th scope="row" className="font-medium">
                {heading}
              </th>
              {values.map((value, i) => (
                <td key={i} className="text-xs">
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Demo({ reset }: { reset: () => void }) {
  const {
    t: { demo: d, common },
  } = useTranslation();
  const demo = useDemo();
  const {
    currentStep,
    complete,
    pending,
    message,
    address,
    innerSig,
    authorization,
    wrappedSig,
    pre,
    txHash,
    txError,
    confirmed,
    post,
    ecdsa,
  } = demo;
  const busy = pending !== null;
  const status = (valid: boolean | null) =>
    valid === null ? common.pending : valid ? common.valid : common.failed;
  const spinner = <Loader2 className="animate-spin" />;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h1 className="text-3xl font-bold tracking-tight">{d.title}</h1>
          {innerSig && (
            <Button variant="outline" size="sm" disabled={busy} onClick={reset}>
              <RotateCcw />
              {d.restart}
            </Button>
          )}
        </div>
        <p className="text-muted-foreground">{d.subtitle}</p>
        <p className="text-sm text-muted-foreground mt-2">
          {d.networkLabel} {browserMode ? d.browserNetwork : chain.name}
        </p>
      </div>

      <ol className="mb-8 flex items-center gap-2 flex-wrap">
        {d.steps.map(({ id, label }) => {
          const done = id < currentStep || complete;
          return (
            <li
              key={id}
              className="flex items-center gap-2"
              aria-current={!done && currentStep === id ? "step" : undefined}
            >
              <Badge
                variant={currentStep === id && !done ? "default" : "outline"}
                className={
                  done ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300" : ""
                }
              >
                {done ? <CheckCircle2 /> : id + ". "}
                {id === 4 && browserMode ? d.localDelegate : label}
              </Badge>
              {id < d.steps.length && <ChevronRight className="size-3 text-zinc-400" />}
            </li>
          );
        })}
      </ol>

      {!browserMode && (!validatorAddress || !hasPayer) && (
        <Alert className="mb-6">
          <AlertTitle>{d.notConfiguredTitle}</AlertTitle>
          <AlertDescription>
            {!validatorAddress ? d.missingValidator : d.missingPayer} {d.localHint}{" "}
            <code>npm run demo:local</code>
          </AlertDescription>
        </Alert>
      )}

      <Step
        title={d.step1Title}
        description={d.step1Desc}
        status={innerSig ? common.done : common.pending}
      >
        <div className="space-y-2">
          <Label htmlFor="message">{d.messageLabel}</Label>
          <Input
            id="message"
            value={message}
            disabled={busy || !!innerSig}
            onChange={(event) => demo.setMessage(event.target.value)}
          />
        </div>
        {address && (
          <p className="font-mono text-xs break-all">
            {d.signer} {address}
          </p>
        )}
        {innerSig && <Signature label={d.signatureLabel} value={innerSig} />}
        <Button onClick={demo.sign} disabled={busy || currentStep !== 1}>
          {pending === "sign" ? spinner : <Play />}
          {innerSig ? d.signedButton : d.signButton}
        </Button>
      </Step>

      <Separator className="my-4" />
      <Step
        title={d.step2Title}
        description={d.step2Desc}
        status={wrappedSig ? common.done : common.pending}
        disabled={currentStep < 2}
      >
        {authorization && wrappedSig && innerSig && (
          <>
            <div className="space-y-2">
              <p className="text-xs font-mono text-zinc-500">{d.authLabel}</p>
              <code className="block rounded-lg bg-zinc-50 dark:bg-zinc-900 p-3 text-xs break-all whitespace-pre-wrap">
                {`chainId: ${authorization.chainId}\ndelegate: ${authorization.address}\nnonce: ${authorization.nonce}`}
              </code>
            </div>
            <ByteLayout inner={innerSig} wrapped={wrappedSig} />
            <Signature label={d.wrappedLabel} value={wrappedSig} />
          </>
        )}
        <Button
          onClick={demo.wrap}
          disabled={busy || currentStep !== 2 || (!browserMode && !validatorAddress)}
        >
          {pending === "wrap" ? spinner : <Layers />}
          {wrappedSig ? d.wrappedButton : d.wrapButton}
        </Button>
      </Step>

      <Separator className="my-4" />
      <Step
        title={d.step3Title}
        description={d.step3Desc}
        status={status(pre)}
        disabled={currentStep < 3}
      >
        {pre !== null && (
          <Result valid={pre} title={pre ? d.verifiedTitle : d.failedTitle}>
            {pre ? d.verifiedDesc : d.failedDesc}
          </Result>
        )}
        {pending === "pre" && <p role="status">{d.simulatingText}</p>}
        <Button onClick={demo.verifyPre} disabled={busy || currentStep !== 3}>
          {pending === "pre" ? spinner : <ShieldCheck />}
          {pre ? d.verifiedButton : d.verifyOffChain}
        </Button>
      </Step>

      <Separator className="my-4" />
      <Step
        title={browserMode ? d.localTitle : d.step4Title}
        description={browserMode ? d.localStep4 : d.step4Desc}
        status={txError ? common.failed : confirmed ? common.done : common.pending}
        disabled={currentStep < 4}
      >
        {pending === "delegate" && <p role="status">{txHash ? d.confirming : d.sendingText}</p>}
        {txHash && (
          <Alert>
            {confirmed && <CheckCircle2 />}
            <AlertTitle>{confirmed ? d.executedTitle : d.submitted}</AlertTitle>
            <AlertDescription className="min-w-0">
              <code className="block text-xs break-all">{txHash}</code>
              {explorer && (
                <a
                  href={`${explorer}/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1"
                >
                  <ExternalLink className="size-3" /> {d.viewExplorer}
                </a>
              )}
            </AlertDescription>
          </Alert>
        )}
        {txError && (
          <Result valid={false} title={d.toast.delegationFailed(txError)}>
            {txHash && d.receiptHint}
          </Result>
        )}
        <Button onClick={demo.delegate} disabled={busy || currentStep !== 4 || !hasPayer}>
          {pending === "delegate" ? spinner : <Code />}
          {confirmed ? d.delegatedButton : txHash ? d.checkReceipt : d.executeDelegation}
        </Button>
      </Step>

      <Separator className="my-4" />
      <Step
        title={d.step5Title}
        description={browserMode ? d.localStep5 : d.step5Desc}
        disabled={!confirmed}
        status={
          complete
            ? common.valid
            : post === false || ecdsa === false
              ? common.failed
              : common.pending
        }
      >
        {pending === "post" && (
          <p role="status" className="flex gap-2">
            {spinner}
            {d.verifyingText}
          </p>
        )}
        {post !== null && (
          <Result valid={post} title={post ? d.stillValidTitle : d.failedPostTitle}>
            {post ? d.stillValidDesc : d.failedDesc}
          </Result>
        )}
        {post === false && (
          <Button onClick={demo.retryPost} disabled={busy}>
            {d.reverify}
          </Button>
        )}
        <p className="font-medium">{d.comparisonTitle}</p>
        <p className="text-sm text-muted-foreground">{d.comparisonDesc}</p>
        {pending === "recover" && <p role="status">{d.recoveringText}</p>}
        {ecdsa !== null && (
          <Result valid={ecdsa} title={ecdsa ? d.ecdsaSuccessTitle : d.ecdsaFailedTitle}>
            {ecdsa ? d.ecdsaSuccessDesc : d.ecdsaFailedDesc}
          </Result>
        )}
        <Button onClick={demo.recover} disabled={busy || !confirmed || ecdsa === true}>
          {pending === "recover" ? spinner : <ShieldCheck />}
          {ecdsa ? d.verifiedButton : d.verifyEcdsa}
        </Button>
        {complete && <Comparison />}
      </Step>

      {complete && (
        <>
          <Separator className="my-8" />
          <Result valid title={d.completeTitle}>
            {d.completeDesc}
          </Result>
        </>
      )}
    </div>
  );
}

export default function DemoPage() {
  const [run, setRun] = useState(0);
  return (
    <>
      <Demo
        key={run}
        reset={() => {
          toast.dismiss();
          setRun(run + 1);
        }}
      />
      <Toaster richColors position="bottom-right" duration={2200} visibleToasts={1} />
    </>
  );
}
