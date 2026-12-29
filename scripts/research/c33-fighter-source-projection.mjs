// Public mechanical feature-reference projection only, not a complete class catalogue or reviewed production batch.
// Upstream v2.10.1 ac1c045bb5bf3eb7cf1cfb85fcbee71b5d455fc4 / blob 9ae216570467c382f5b9c785b3a0fb16137b1fda.
// Upstream v2.23.0 b68167fa6d9df05ca2c5bbc6e7b523e662cab1f7 / blob adc38fcf2bdd4db9045c1e6fb849fca392591f68.
export const fullFighterProjection = () => ({
  "name": "Fighter",
  "source": "XPHB",
  "edition": "one",
  "hd": {
    "number": 1,
    "faces": 10
  },
  "proficiency": [
    "str",
    "con"
  ],
  "classFeatures": [
    "Fighting Style|Fighter|XPHB|1",
    "Second Wind|Fighter|XPHB|1",
    "Weapon Mastery|Fighter|XPHB|1",
    "Action Surge|Fighter|XPHB|2",
    "Tactical Mind|Fighter|XPHB|2",
    {
      "classFeature": "Fighter Subclass|Fighter|XPHB|3",
      "gainSubclassFeature": true
    },
    "Ability Score Improvement|Fighter|XPHB|4",
    "Extra Attack|Fighter|XPHB|5",
    "Tactical Shift|Fighter|XPHB|5",
    "Ability Score Improvement|Fighter|XPHB|6",
    {
      "classFeature": "Subclass Feature|Fighter|XPHB|7",
      "gainSubclassFeature": true
    },
    "Ability Score Improvement|Fighter|XPHB|8",
    "Indomitable|Fighter|XPHB|9",
    "Tactical Master|Fighter|XPHB|9",
    {
      "classFeature": "Subclass Feature|Fighter|XPHB|10",
      "gainSubclassFeature": true
    },
    "Two Extra Attacks|Fighter|XPHB|11",
    "Ability Score Improvement|Fighter|XPHB|12",
    "Indomitable|Fighter|XPHB|13",
    "Studied Attacks|Fighter|XPHB|13",
    "Ability Score Improvement|Fighter|XPHB|14",
    {
      "classFeature": "Subclass Feature|Fighter|XPHB|15",
      "gainSubclassFeature": true
    },
    "Ability Score Improvement|Fighter|XPHB|16",
    "Action Surge|Fighter|XPHB|17",
    "Indomitable|Fighter|XPHB|17",
    {
      "classFeature": "Subclass Feature|Fighter|XPHB|18",
      "gainSubclassFeature": true
    },
    "Epic Boon|Fighter|XPHB|19",
    "Three Extra Attacks|Fighter|XPHB|20"
  ]
});
