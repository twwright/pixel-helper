export function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="relative w-24 h-24 mb-6">
        <div className="absolute inset-0 border-4 border-primary-200 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
      
      <h2 className="text-2xl font-semibold text-gray-900 mb-2">
        Analyzing Page
      </h2>
      
      <p className="text-gray-600 mb-6 text-center max-w-md">
        Scanning for StackAdapt pixels, checking network requests, and validating implementation...
      </p>
      
      <div className="space-y-2 text-sm text-gray-500">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
          <span>Loading page with headless browser</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-100"></div>
          <span>Monitoring network requests</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-200"></div>
          <span>Detecting pixel implementations</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-300"></div>
          <span>Validating configuration</span>
        </div>
      </div>
      
      <p className="text-xs text-gray-400 mt-8">
        This usually takes 10-30 seconds
      </p>
    </div>
  );
}

