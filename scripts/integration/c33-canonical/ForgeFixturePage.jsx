// Copied to a temporary Next route only in the signed disposable job.
import { useEffect, useState } from "react";
import NewNpcModalV3 from "../components/NewNpcModalV3";
import CharacterLevelUpChoices from "../components/CharacterLevelUpChoices";
import C33NpcProfileHost, { useC33Actor } from "../components/C33NpcProfileHost";
import { c33ProfileCandidate } from "../utils/c33ProfileCandidate";
import { supabase } from "../utils/supabaseClient";

export async function getServerSideProps() {
  return c33ProfileCandidate ? { props: {} } : { notFound: true };
}

export default function ForgeFixturePage() {
  const [mode, setMode] = useState(null);
  const actorId = useC33Actor();
  useEffect(() => {
    window.i2jMounted = {
      async login(email, password) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setMode({ kind: "forge" });
        return data.user.id;
      },
      openProfile(id) {
        setMode({ kind: "profile", id });
      },
      async advance(id) {
        const args = { p_character_id: id };
        const begin = await supabase.rpc("begin_character_level_up_v1", args);
        if (begin.error) throw begin.error;
        const review = await supabase.rpc("get_character_level_up_review_v1", args);
        if (review.error) throw review.error;
        window.i2jMounted.completed = null;
        setMode({ kind: "advance", id, review: review.data });
        return review.data;
      },
      spend(id, assignment) {
        return supabase.rpc("update_character_spell_use_v1", {
          p_character_id: id, p_assignment_id: assignment, p_operation: "use",
        }).then(({ data, error }) => ({ data, error }));
      },
    };
    return () => { delete window.i2jMounted; };
  }, []);

  return <main>
    {mode?.kind === "forge" && <NewNpcModalV3 show mode="player" locations={[]}
      draftStorageScope="i2j-mounted-lifecycle" onClose={() => setMode(null)}
      onCreated={row => {
        window.i2jMounted.created = row;
        setMode(null);
      }} />}
    {mode?.kind === "profile" && <C33NpcProfileHost characterId={mode.id} actorId={actorId} readOnlyShop />}
    {mode?.kind === "advance" && <CharacterLevelUpChoices key={mode.review.session.id}
      character={{ id: mode.id }} review={mode.review}
      onCompleted={result => {
        window.i2jMounted.completed = result;
        setMode(null);
      }} />}
  </main>;
}
