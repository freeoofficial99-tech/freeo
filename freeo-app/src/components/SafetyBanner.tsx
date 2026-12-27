import { AlertTriangle } from 'lucide-react';

export default function SafetyBanner() {
  return (
    <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
      <div className="flex items-start space-x-3">
        <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="font-semibold text-orange-900 mb-1">Stay safe during handover</h4>
          <ul className="text-sm text-orange-800 space-y-1">
            <li>• Meet in a public spot or at the security gate during daylight hours</li>
            <li>• Never pay money, UPI, or delivery fees — everything on Freeo is free</li>
            <li>• Bring someone along when picking up large or heavy items</li>
            <li>• Never share OTPs, ID copies, or bank details</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
