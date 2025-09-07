"use client";
import { ReactNode } from "react";

export default function InterviewCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="border rounded-2xl shadow-md p-5 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <h2 className="text-lg font-semibold mb-4 flex items-center">{title}</h2>
      <div>{children}</div>
    </div>
  );
}
