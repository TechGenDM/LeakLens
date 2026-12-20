"use client";

import React, { useState } from "react";
import { ArrowRight, Upload, Lock, Download } from "lucide-react";
import { SAMPLES } from "./samples";

interface WelcomeScreenProps {
  onTrySample: (id: string) => void;
  onFile: (file: File) => void;
  onBrowse: () => void;
}

const STEPS = [
  {
    n: "1",
    title: "Review what we found",
    body: "We group your charges and flag the ones worth a second look, with a plain reason for each.",
  },
  {
    n: "2",
    title: "Pick what to cancel",
    body: "Switch on Cancel for anything you don't need and watch your yearly savings add up.",
  },
  {
    n: "3",
    title: "Cancel in a minute",
    body: "Get a ready-to-send cancellation email and a calendar reminder before the next charge.",
  },
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onTrySample, onFile, onBrowse }) => {
  const [picked, setPicked] = useState(SAMPLES[0].id);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-8 pt-12 sm:pt-16 pb-14 flex flex-col gap-10 sm:gap-12">
      <section className="max-w-[760px] flex flex-col gap-4">
        <span className="font-mono text-xs font-semibold tracking-[0.08em] text-[#0D6E52]">FREE SUBSCRIPTION CHECKUP</span>
        <h1 className="font-serif text-[44px] sm:text-[64px] leading-[1.04] tracking-[-0.02em] text-[#111315]">
          Find the subscriptions quietly draining your money.
        </h1>
        <p className="text-base sm:text-lg leading-relaxed text-[#5A5D64]">
          Give us a bank statement and we&apos;ll spot forgotten subscriptions, price hikes and double charges, then
          help you cancel them.
        </p>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Path 1: sample data */}
        <div className="bg-[#FDFCF9] border border-[#DFDBD0] rounded-[6px] p-6 sm:p-8 flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[22px] font-bold text-[#111315]">Try it with sample data</h2>
            <p className="text-[15px] text-[#5A5D64]">No upload needed. Pick a made-up person and see what LeakLens finds.</p>
          </div>
          <div role="radiogroup" aria-label="Sample person" className="flex flex-col gap-2.5">
            {SAMPLES.map((s) => {
              const on = picked === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPicked(s.id)}
                  className={`flex items-center gap-3.5 w-full min-h-[56px] px-4 py-3.5 rounded-[4px] border text-left cursor-pointer transition-colors ${
                    on ? "bg-[#E6F4EF] border-[#0D6E52]" : "bg-[#FDFCF9] border-[#DFDBD0] hover:border-[#111315]/40"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`shrink-0 w-4 h-4 rounded-full box-border ${
                      on ? "border-[5px] border-[#0D6E52]" : "border-[1.5px] border-[#8A8D93]"
                    }`}
                  />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-semibold text-[#111315]">{s.name}</span>
                    <span className="text-[13px] text-[#5A5D64]">{s.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onTrySample(picked)}
            className="self-start inline-flex items-center gap-2 px-5 py-3.5 rounded-[4px] bg-[#111315] text-[#FDFCF9] text-[15px] font-semibold hover:bg-[#2A2D32] cursor-pointer"
          >
            See what we find
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Path 2: own statement */}
        <div className="bg-[#FDFCF9] border border-[#DFDBD0] rounded-[6px] p-6 sm:p-8 flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[22px] font-bold text-[#111315]">Check my own statement</h2>
            <p className="text-[15px] text-[#5A5D64]">Export a CSV from your bank or card app and drop it here.</p>
          </div>
          <button
            type="button"
            onClick={onBrowse}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`w-full rounded-[6px] border-[1.5px] border-dashed px-5 py-8 flex flex-col items-center gap-2.5 text-center cursor-pointer transition-colors ${
              dragging ? "border-[#0D6E52] bg-[#E6F4EF]" : "border-[#B9B4A6] bg-[#F6F4EE] hover:border-[#111315]/50"
            }`}
          >
            <Upload className="w-7 h-7 text-[#5A5D64]" aria-hidden="true" />
            <span className="text-[15px] font-semibold text-[#111315]">Drop your .csv file here</span>
            <span className="text-[13px] text-[#5A5D64]">
              or <span className="underline">browse your computer</span>
            </span>
          </button>
          <div className="flex flex-col gap-2.5 text-[13px] text-[#5A5D64] leading-relaxed">
            <p>
              Most bank exports work. We look for a <b className="text-[#111315] font-semibold">date</b>, a{" "}
              <b className="text-[#111315] font-semibold">description</b> and an{" "}
              <b className="text-[#111315] font-semibold">amount</b> (or separate debit and credit columns).{" "}
              <a
                href="/leaklens-template.csv"
                download
                className="inline-flex items-center gap-1 font-semibold text-[#0D6E52] underline underline-offset-2"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download a template
              </a>
            </p>
            <p className="flex items-start gap-2">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#0D6E52]" aria-hidden="true" />
              <span>
                Your file is sent to the LeakLens server to be analysed and isn&apos;t saved. This is a public demo, so
                try the sample data first if you&apos;d rather not upload.
              </span>
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-[#DFDBD0] pt-7 grid grid-cols-1 md:grid-cols-3 gap-6">
        {STEPS.map((s) => (
          <div key={s.n} className="flex gap-3.5 items-start">
            <span className="shrink-0 w-8 h-8 rounded-full border border-[#111315] flex items-center justify-center font-mono text-[13px] font-semibold">
              {s.n}
            </span>
            <div className="flex flex-col gap-1">
              <span className="text-base font-bold text-[#111315]">{s.title}</span>
              <span className="text-sm text-[#5A5D64] leading-relaxed">{s.body}</span>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
};
