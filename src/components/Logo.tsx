export function Logo({ className, showText = true }: { className?: string, showText?: boolean }) {
  const imgSrc = "/assets/images/logo.png";

  if (!showText) {
    return (
      <img 
        src={imgSrc} 
        alt="Logo HQE SAS" 
        className={`object-contain ${className || 'h-10'}`}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img 
        src={imgSrc} 
        alt="Logo HQE SAS" 
        className="h-full w-auto object-contain max-h-12"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}

