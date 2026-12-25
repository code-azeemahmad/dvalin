import React from 'react';

export const Section: React.FC<{ title: string; note: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <section className="border-t border-tide-line py-5 first:border-t-0 first:pt-0">
    <h2 className="font-mono text-sm font-bold text-white">{title}</h2>
    <p className="mb-3 mt-0.5 text-xs text-tide-mist">{note}</p>
    {children}
  </section>
);
