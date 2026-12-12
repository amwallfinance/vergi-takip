import React from "react";

const Block = ({ className }) => (
  <div className={`animate-pulse rounded-xl bg-muted ${className}`} />
);

export default function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-64 animate-pulse rounded-2xl bg-sidebar md:h-72" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Block className="h-40 lg:col-span-3" />
        <Block className="h-40 lg:col-span-3" />
        <Block className="h-40 lg:col-span-6" />
      </div>
      <Block className="h-64" />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Block className="h-56" />
        <Block className="h-56" />
        <Block className="h-56" />
      </div>
    </div>
  );
}