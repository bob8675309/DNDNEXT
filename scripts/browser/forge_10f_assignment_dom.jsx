import { useState } from "react";
import { createRoot } from "react-dom/client";
import AssignItemButton from "../../components/AssignItemButton";

const recipients = {
  npc: { ownerType: "npc", ownerId: "mira-lantern" },
  merchant: { ownerType: "merchant", ownerId: "bralen-stables" },
  player: { ownerType: "player", ownerId: "fictional-player" },
  default: {},
};
const item = {
  id: "training-shield", name: "Training Shield", type: "armor", rarity: "common",
  weight: 6, cost: 10, bonusAc: 2,
  card_payload: { bonusSavingThrow: 1 },
};

function Fixture() {
  const [completed, setCompleted] = useState(0);
  const recipient = recipients[window.assignmentRecipient];
  if (!recipient) throw new Error("Unknown fictional recipient");
  return <main>
    <h1>Item assignment fixture</h1>
    <AssignItemButton {...recipient} item={item} className="fixture-assign"
      onAssigned={() => setCompleted(value => value + 1)}>Give Training Shield</AssignItemButton>
    <output id="completed">{completed}</output>
  </main>;
}

createRoot(document.getElementById("fixture-root")).render(<Fixture />);
