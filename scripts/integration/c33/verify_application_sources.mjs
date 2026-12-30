import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const pins = {
  "components/C33CombinedPlayerProfileCandidate.js": "bb9a849f1d6a4bdb7b06cedd90ca6f9a3d7820c3",
  "components/C33CombinedScopedNpc.jsx": "94b1b71413321bdf4f0d9bc7677c165158045bb0",
  "components/C33CombinedScopedSheet.jsx": "f2f45b2bbcf7efcbb46c266f86236c67528662fc",
  "components/C33InventoryProfileConsumer.jsx": "9016bdccfc68df78badf06135616641567235f88",
  "components/C33MerchantStockControls.js": "25237d23bada1a7c0d15b757fa09b51579c2cbe3",
  "components/C33NpcProfileHost.js": "0beaa1ea02768a836e6698ec259a4e33ad74493d",
  "components/C33ReadOnlyClassView.js": "75b1f04360808da6bbec4fe8cc96e582d7dcc2c6",
  "components/CharacterSheetPanel.js": "b757003cfed1c7646e3d6c1bc32211a38545fa3d",
  "components/GlobalNpcProfileOverlay.js": "66b1d755373aa9c37f61c46596d87d9fc17c90c0",
  "components/MerchantPanel.js": "448f8e06172b889201239ae84c84983098b449f4",
  "components/PlayerCharacterProfilePanel.js": "754a527251092249d6a44ace244bcab2e8f9ffdc",
  "components/character/AdminCharacterPermissionsPanel.js": "c49bea9def0bd8c62ebdc1afaeccb582dcdd111a",
  "components/character/C33CombinedInteractionCandidate.jsx": "ffaa8ca93fa0080958de938be8654d53a898c1db",
  "components/character/C33InventoryClassMount.js": "b7cd06a5bb245a65e108aed7cab6241f3ebb8192",
  "components/character/C33SharedProfileHost.jsx": "7873317ce18b7981a125552152f6bedc87a8c1cc",
  "pages/_app.js": "ea3b5ecb041d26c2e4d8b416ae1e0273098b9204",
  "pages/inventory.js": "62ae2d09b70b8fe493da92781d140f7b9866d1a5",
  "pages/npcs.js": "f8f5d595ee0ac05eb3e4916488233cb636acca13",
  "styles/global-npc-profile.css": "5a605f6b38257d8dfe3e5d8d1ed043121b09ec28",
  "utils/c33G2ProfileListingCandidate.js": "7e214ebcbc63fefc84c467bc89c55e0df3bbf096",
  "utils/c33InventorySharedProfileCandidate.js": "45dd9a0d4377989675f5439029f8cae7e421b2c9",
  "utils/c33ManagerWrite.js": "c9aebc51aa75119d54b6e92c231fcaa70b692619",
  "utils/c33SharedProfileCandidate.js": "7cb58e3203c6f8c89ed117da48d862aa5cb7e64c",
  "utils/npcProfileOverlay.js": "3d809c47a9aaae18d0e7e5ec6500199a9266baac",
  "utils/useC33MerchantCommerce.js": "e234c13de0c40928e70f0048a899731449dc4e36",
  "utils/useWallet.js": "a46640373f7041e525d645e024e8ad5fcc6ce763",
};
const mounted = {
  "pages/npcs.js": "components/C33NpcManagerRoute.js",
  "pages/inventory.js": "components/C33InventoryRoute.js",
};
const hash = path => execFileSync("git", ["hash-object", path], {encoding:"utf8"}).trim();
assert.equal(Object.keys(pins).length, 26);
for (const [path, expected] of Object.entries(pins)) {
  const source = mounted[path] ?? path;
  assert.equal(hash("scripts/integration/c33-canonical/application/" + path), expected, path);
  assert.equal(hash(source), expected, source);
}
console.log("PASS 26 pinned application sources including both mounted route modules");
