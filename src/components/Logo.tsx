export function Logo({ className, showText = true }: { className?: string, showText?: boolean }) {
  const imgSrc = "https://media.licdn.com/dms/image/v2/C560BAQGOC45Mzy4hLQ/company-logo_200_200/company-logo_200_200/0/1631390465130?e=2147483647&v=beta&t=1IlYNMNNGraDobgXdES-LnVpYfYjL44nnE9Y7P0EUtc";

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

