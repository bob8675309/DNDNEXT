// Installed as a temporary Next route by the signed workflow only.
import { useEffect, useState } from "react";
import CreatorBackstoryPanel from "../components/CreatorBackstoryPanel";
import { supabase } from "../utils/supabaseClient";

export async function getServerSideProps({ query }) {
  const id = String(query.id || "");
  if (!/^[0-9a-f-]{36}$/.test(id)) return { notFound: true };
  return { props: { id } };
}

export default function StoryFixturePage({ id }) {
  const [actor, setActor] = useState(undefined);
  const [error, setError] = useState("");
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setActor(session?.user?.id ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function signIn(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = await supabase.auth.signInWithPassword({
      email: form.get("email"),
      password: form.get("password"),
    });
    setError(result.error ? "Local sign-in failed" : "");
  }

  return (
    <main data-testid="story-fixture" data-actor={actor ?? (actor === null ? "anonymous" : "pending")}>
      {error && <p role="alert">{error}</p>}
      {actor ? (
        <>
          <button type="button" onClick={() => supabase.auth.signOut()}>End fixture session</button>
          <CreatorBackstoryPanel key={actor + ":" + id} characterId={id} />
        </>
      ) : (
        <form onSubmit={signIn}>
          <label>Fixture email <input name="email" type="email" /></label>
          <label>Fixture password <input name="password" type="password" /></label>
          <button type="submit">Start fixture session</button>
        </form>
      )}
    </main>
  );
}
