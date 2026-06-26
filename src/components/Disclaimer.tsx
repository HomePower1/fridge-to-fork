interface DisclaimerProps {
  aiEnabled: boolean;
}

export function Disclaimer({ aiEnabled }: DisclaimerProps) {
  return (
    <footer className="disclaimer" role="contentinfo">
      <p>
        <strong>⚠ Freshness estimates are approximate.</strong> When in doubt, check smell,
        appearance, packaging dates, and food safety guidance. Items past their estimated date
        are flagged with “Use caution” — never rely on this app alone to judge whether food is
        safe to eat.
      </p>
      <p className="disclaimer__fine">
        Your fridge is saved locally in your browser.{' '}
        {aiEnabled
          ? 'Receipt photos you scan and inventory names you generate recipes from are sent to your own configured Azure OpenAI endpoint to be processed — and aren’t stored by this app.'
          : 'AI features are off, so nothing leaves your browser.'}
      </p>
    </footer>
  );
}
