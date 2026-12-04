import { useState } from "react";
import { c33InventoryWriterCandidate } from "../utils/c33ProfileCandidate";
import { supabase } from "../utils/supabaseClient";

export async function getServerSideProps() {
  return c33InventoryWriterCandidate ? { props: {} } : { notFound: true };
}

export default function InventoryFixtureSignIn() {
  const [result, setResult] = useState("");
  async function signIn(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: form.get("email"), password: form.get("password"),
    });
    setResult(error ? "Sign-in failed" : data.user.id);
  }
  return <main>
    <form onSubmit={signIn}>
      <label>Fixture email <input name="email" type="email" /></label>
      <label>Fixture password <input name="password" type="password" /></label>
      <button type="submit">Start fixture session</button>
    </form>
    <button type="button" onClick={async () => {
      const { error } = await supabase.auth.signOut();
      setResult(error ? "Sign-out failed" : "Signed out");
    }}>End fixture session</button>
    <output>{result}</output>
  </main>;
}
