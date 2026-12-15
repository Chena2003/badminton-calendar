import { useState } from 'react';

export default function LintProbe({ enabled }: { enabled: boolean }) {
  if (enabled) {
    useState(0);
  }
  return null;
}
