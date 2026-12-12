import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api/client';
import {
  X,
  Zap,
  ExternalLink,
  CheckCircle2,
  Copy,
  AlertCircle,
  Smartphone,
  CreditCard,
  Globe,
  Ticket as TicketIcon,
  Building,
  Calendar,
  MapPin,
} from 'lucide-react';

const buildUpiString = (upiId, amount, eventTitle) => {
  const note = encodeURIComponent(`Event: ${eventTitle}`.slice(0, 50));
  const name = encodeURIComponent('CampusForge Events');
  return `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${name}&am=${amount}&cu=INR&tn=${note}`;
};

const UPIQRCode = ({ upiId, amount, eventTitle }) => {
  const upiString = buildUpiString(upiId || 'campusforge@upi', amount, eventTitle || 'Event');

  return (
    <div className="flex flex-col items-center p-4 bg-light-surface-container-low border border-light-outline-variant rounded">
      <div className="p-3 bg-light-surface rounded border border-light-outline-variant">
        <QRCodeSVG
          value={upiString}
          size={156}
          bgColor="#ffffff"
          fgColor="#171923"
          level="M"
          includeMargin={false}
        />
      </div>

      <div className="mt-3 text-center space-y-0.5">
        <div className="font-label text-label-md text-light-on-surface-variant">Scan with any UPI app</div>
        <div className="font-mono text-mono-sm text-light-on-surface">{upiId || 'campusforge@upi'}</div>
        <div className="font-headline text-headline-md text-light-primary tabular-nums">₹{amount}</div>
      </div>

      <div className="flex items-center gap-1.5 mt-2.5">
        {['GPay', 'PhonePe', 'Paytm'].map((appName) => (
          <span
            key={appName}
            className="px-2 py-0.5 rounded-sm font-label text-label-md bg-light-surface border border-light-outline-variant text-light-on-surface-variant"
          >
            {appName}
          </span>
        ))}
      </div>

      <a
        href={upiString}
        className="mt-2.5 font-label text-label-md text-light-primary hover:underline"
      >
        Open UPI app on mobile
      </a>
    </div>
  );
};

const DigitalTicket = ({ registration, onClose }) => {
  const [copied, setCopied] = useState(false);

  const copyTicket = () => {
    navigator.clipboard.writeText(registration.ticket_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="text-center space-y-4">
      <div className="w-12 h-12 bg-success-container rounded flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-6 h-6 text-success" />
      </div>
      <div>
        <h3 className="font-headline text-headline-md text-light-on-surface">
          {registration.status === 'pending_verification'
            ? 'Registration submitted (pending payment check)'
            : 'Registration confirmed'}
        </h3>
        <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
          {registration.status === 'pending_verification'
            ? 'Your UTR has been recorded. Your pass will be verified by the organizer.'
            : 'Your digital event pass has been issued.'}
        </p>
      </div>

      <div className="bg-light-inverse-surface rounded-md p-5 text-light-inverse-on-surface text-left border border-light-outline-variant">
        <div className="flex items-center gap-2 mb-3">
          <TicketIcon className="w-4 h-4 text-light-inverse-primary" />
          <span className="font-label text-label-md text-light-inverse-primary uppercase tracking-wider">
            CampusForge Event Pass
          </span>
        </div>

        <h4 className="font-title text-title-lg text-white leading-snug mb-3">
          {registration.opportunity_title}
        </h4>

        <div className="space-y-1.5 font-label text-label-md text-white/75">
          {registration.event_venue && (
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{registration.event_venue}</span>
            </div>
          )}
          {registration.event_start_at && (
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>{new Date(registration.event_start_at).toLocaleString()}</span>
            </div>
          )}
          {registration.college && (
            <div className="flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 shrink-0" />
              <span>{registration.college}</span>
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-white/15">
          <div className="font-label text-label-md text-white/60 uppercase tracking-wider mb-1">
            Ticket code
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-title-lg tracking-wider text-white">
              {registration.ticket_code}
            </span>
            <button
              type="button"
              onClick={copyTicket}
              aria-label="Copy ticket code"
              className="p-1.5 rounded bg-white/10 hover:bg-white/20 transition-colors"
            >
              {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="mt-3 pt-2.5 border-t border-white/10 font-label text-label-md text-white/75 flex items-center justify-between">
          <span>Attendee: {registration.attendee_name}</span>
          {registration.payment_status === 'paid_upi' && (
            <span className="bg-success-container text-on-success-container px-2 py-0.5 rounded-sm font-mono text-mono-sm">
              ₹{registration.amount_paid} paid
            </span>
          )}
          {registration.payment_status === 'pending_upi_verification' && (
            <span className="bg-warning-container text-on-warning-container px-2 py-0.5 rounded-sm font-mono text-mono-sm">
              ₹{registration.amount_paid} pending verify
            </span>
          )}
          {registration.payment_status === 'external_form_pending' && (
            <span className="bg-warning-container text-on-warning-container px-2 py-0.5 rounded-sm">
              Form pending verify
            </span>
          )}
          {registration.payment_status === 'paid_demo' && (
            <span className="bg-warning-container text-on-warning-container px-2 py-0.5 rounded-sm">
              Demo pay
            </span>
          )}
          {registration.payment_status === 'free' && (
            <span className="bg-success-container text-on-success-container px-2 py-0.5 rounded-sm">
              Free entry
            </span>
          )}
          {registration.payment_status === 'external_form' && (
            <span className="bg-light-tertiary-container text-light-on-tertiary-container px-2 py-0.5 rounded-sm">
              Form tracked
            </span>
          )}
        </div>
      </div>

      <p className="font-body text-body-md text-light-on-surface-variant">
        Save ticket code <strong className="font-mono text-light-on-surface">{registration.ticket_code}</strong> for venue check-in.
      </p>

      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded transition-colors duration-state-change"
      >
        Done
      </button>
    </div>
  );
};

export const EventCheckoutModal = ({ opp, currentUser, onClose, onSuccess }) => {
  const isPaid = opp.is_paid && opp.fee_amount > 0;
  const hasExternalLink = opp.registration_link && opp.registration_link.trim();
  const regType = opp.registration_type || 'both';
  const showNative = regType === 'native' || regType === 'both';
  const showExternal = (regType === 'external_link' || regType === 'both') && hasExternalLink;
  const allowDemoPay = import.meta.env.VITE_ALLOW_DEMO_PAY === 'true';

  const [step, setStep] = useState('choose');
  const [payMode, setPayMode] = useState(isPaid ? 'upi_utr' : 'free');
  const [utrRef, setUtrRef] = useState('');
  const [attendeePhone, setAttendeePhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState(null);

  const handleNativeRegister = async (method) => {
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        attendee_name: currentUser?.name || 'Student',
        attendee_email: currentUser?.email || '',
        attendee_college: currentUser?.college || '',
        attendee_phone: attendeePhone || null,
        payment_method: method,
        payment_reference: method === 'upi_utr' ? utrRef.trim() : null,
        amount_paid: isPaid ? opp.fee_amount : 0,
      };
      const result = await api.registerForEvent(opp.id, payload);
      setTicket(result);
      setStep('success');
      if (onSuccess) onSuccess(result);
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExternalFormTrack = async () => {
    window.open(opp.registration_link, '_blank', 'noreferrer');
    try {
      const payload = {
        attendee_name: currentUser?.name || 'Student',
        attendee_email: currentUser?.email || '',
        attendee_college: currentUser?.college || '',
        payment_method: 'google_form',
        amount_paid: 0,
      };
      const result = await api.registerForEvent(opp.id, payload);
      setTicket(result);
      setStep('success');
      if (onSuccess) onSuccess(result);
    } catch (_) {
      // Silently ignore duplicate registration error when opening external link
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-inverse-surface/40 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-md w-full shadow-xl relative cf-enter">
        <div className="flex items-start justify-between p-5 pb-4 border-b border-light-outline-variant">
          <div className="min-w-0">
            <h2 className="font-title text-title-lg text-light-on-surface leading-snug">{opp.title}</h2>
            <p className="font-label text-label-md text-light-on-surface-variant mt-0.5 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {opp.organizer_name}
                {opp.college ? ` · ${opp.college}` : ''}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="p-1.5 text-light-on-surface-variant hover:text-light-on-surface rounded hover:bg-light-surface-container-low transition-colors ml-2 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          {step === 'choose' && (
            <div className="space-y-4">
              {isPaid ? (
                <div className="flex items-center justify-between p-3 bg-warning-container border border-light-outline-variant rounded">
                  <span className="font-label text-label-lg text-on-warning-container">Registration fee</span>
                  <span className="font-headline text-headline-md text-on-warning-container tabular-nums">
                    ₹{opp.fee_amount}
                  </span>
                </div>
              ) : (
                <div className="p-3 bg-success-container rounded font-label text-label-lg text-on-success-container text-center">
                  Free event — no registration fee required
                </div>
              )}

              <div className="space-y-2.5">
                {showNative && (
                  <button
                    type="button"
                    onClick={() => (isPaid ? setStep('native_pay') : handleNativeRegister('free'))}
                    disabled={submitting}
                    className="w-full p-4 rounded border border-light-primary bg-light-primary-container hover:bg-light-surface-container-low text-left transition-colors duration-state-change disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-light-primary text-light-on-primary rounded">
                          {isPaid ? <CreditCard className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="font-title text-title-md text-light-on-surface">
                            {isPaid ? 'Pay & register instantly' : '1-click register'}
                          </div>
                          <div className="font-label text-label-md text-light-on-surface-variant">
                            {isPaid
                              ? `Pay ₹${opp.fee_amount} via UPI · Immediate digital ticket`
                              : 'Register now and receive your digital event pass'}
                          </div>
                        </div>
                      </div>
                      <span className="font-label text-label-md bg-light-surface text-light-primary border border-light-outline-variant px-2 py-0.5 rounded-sm shrink-0">
                        Recommended
                      </span>
                    </div>
                  </button>
                )}

                {showExternal && (
                  <button
                    type="button"
                    onClick={handleExternalFormTrack}
                    className="w-full p-4 rounded border border-light-outline-variant hover:border-light-primary bg-light-surface hover:bg-light-surface-container-low text-left transition-colors duration-state-change"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-light-surface-container text-light-on-surface-variant rounded">
                        <Globe className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-title text-title-md text-light-on-surface flex items-center gap-1.5">
                          Register via Google Form
                          <ExternalLink className="w-3.5 h-3.5 text-light-on-surface-variant" />
                        </div>
                        <div className="font-label text-label-md text-light-on-surface-variant">
                          Opens the organizer&apos;s external registration form in a new tab
                        </div>
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {error && (
                <div className="p-3 bg-light-error-container rounded font-label text-label-md text-light-on-error-container flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          )}

          {step === 'native_pay' && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="font-title text-title-lg text-light-on-surface">Complete payment</h3>
                <p className="font-label text-label-md text-light-on-surface-variant mt-0.5">
                  Scan QR or use any UPI app to pay ₹{opp.fee_amount}
                </p>
              </div>

              <UPIQRCode upiId={opp.host_upi_id} amount={opp.fee_amount} eventTitle={opp.title} />

              {allowDemoPay && (
                <div className="grid grid-cols-2 gap-1 p-1 rounded bg-light-surface-container border border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => setPayMode('upi_utr')}
                    className={`py-1.5 rounded-sm font-label text-label-md flex items-center justify-center gap-1.5 transition-colors ${
                      payMode === 'upi_utr'
                        ? 'bg-light-surface text-light-on-surface border border-light-outline-variant'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Enter UTR number
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayMode('demo_instant')}
                    className={`py-1.5 rounded-sm font-label text-label-md flex items-center justify-center gap-1.5 transition-colors ${
                      payMode === 'demo_instant'
                        ? 'bg-light-surface text-light-on-surface border border-light-outline-variant'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Demo pay
                  </button>
                </div>
              )}

              {payMode === 'upi_utr' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-label text-label-md text-light-on-surface mb-1">
                      UPI transaction reference (UTR number) *
                    </label>
                    <input
                      type="text"
                      placeholder="12-digit UTR e.g. 429182749102"
                      value={utrRef}
                      onChange={(e) => setUtrRef(e.target.value)}
                      className="w-full px-3 py-2 text-body-md bg-light-surface border border-light-outline-variant rounded focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo font-mono"
                    />
                    <p className="font-label text-label-md text-light-on-surface-variant mt-1">
                      Find the 12-digit UTR in your UPI app transaction history after payment.
                    </p>
                  </div>
                  <div>
                    <label className="block font-label text-label-md text-light-on-surface mb-1">
                      Phone number (optional)
                    </label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={attendeePhone}
                      onChange={(e) => setAttendeePhone(e.target.value)}
                      className="w-full px-3 py-2 text-body-md bg-light-surface border border-light-outline-variant rounded focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-brand-indigo"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNativeRegister('upi_utr')}
                    disabled={submitting || !/^[A-Za-z0-9]{12,22}$/.test(utrRef.trim())}
                    className="w-full py-2.5 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : `Submit ₹${opp.fee_amount} UTR & register`}
                  </button>
                </div>
              )}

              {payMode === 'demo_instant' && (
                <div className="space-y-3">
                  <div className="p-3 bg-warning-container rounded font-label text-label-md text-on-warning-container">
                    <strong>Demo mode:</strong> Instantly confirms registration without transferring funds so evaluators can verify the full ticketing flow.
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNativeRegister('demo_instant')}
                    disabled={submitting}
                    className="w-full py-2.5 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Zap className="w-4 h-4" />
                    {submitting ? 'Processing...' : `Instant pay ₹${opp.fee_amount} (Demo)`}
                  </button>
                </div>
              )}

              {error && (
                <div className="p-3 bg-light-error-container rounded font-label text-label-md text-light-on-error-container flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setStep('choose')}
                className="w-full py-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface transition-colors"
              >
                ← Back to registration options
              </button>
            </div>
          )}

          {step === 'success' && ticket && (
            <DigitalTicket registration={ticket} onClose={onClose} />
          )}
        </div>
      </div>
    </div>
  );
};
