interface ContentPlaceholderProps {
  title: string;
  description: string;
}

export function ContentPlaceholder({ title, description }: ContentPlaceholderProps) {
  return (
    <div className="mt-12 rounded-2xl border border-bronze/20 bg-gradient-to-br from-walnut/55 to-espresso/80 p-7 md:p-10">
      <p className="text-[10px] font-bold tracking-[0.24em] text-bronze uppercase">
        Information pending verification
      </p>
      <h3 className="mt-4 font-display text-2xl text-sand md:text-3xl">{title}</h3>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-sand/60 md:text-base">
        {description}
      </p>
    </div>
  );
}
