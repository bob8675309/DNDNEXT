import React from "react";
import CombinedInteraction from "./C33CombinedInteractionCandidate";
import { c33SharedProfileCandidate } from "../../utils/c33SharedProfileCandidate";

// Checked-in local research host. Existing application consumers stay on
// their accepted path until this composition passes its own signed tests.
export default function C33SharedProfileHost(props) {
  if (!c33SharedProfileCandidate) return null;
  return <CombinedInteraction {...props} />;
}
