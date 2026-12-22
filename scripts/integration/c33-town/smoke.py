"""Signed transport test only, fresh public Supabase CLI c33town stack."""
from adapter import Lab, Session, require
import time

lab=Lab(smoke=True)
import offline_http, diagnostics
with offline_http.transport(lab,diagnostics.resolve(diagnostics.AUTH)):
    require(lab.sql("select to_regclass('public.inventory_items') is null and to_regprocedure('public.c33_identity()') is null")=="t")
    lab.sql("""create function public.c33_identity() returns uuid language sql stable as 'select auth.uid()';
    revoke execute on function public.c33_identity() from public,anon;
    grant execute on function public.c33_identity() to authenticated;
    notify pgrst,'reload schema';""")
    try:
        time.sleep(1)
        a=Session(lab)
        b=Session(lab,a.credentials)
        c=Session(lab)
        require(a.token!=b.token and a.expected_id==b.expected_id!=c.expected_id)
        for s in [a,b,c]:
            require(s.request("rpc/c33_identity",{})==s.expected_id)
    finally:
        lab.sql("drop function public.c33_identity(); notify pgrst,'reload schema';")
    print("PASS separate GoTrue sessions and PostgREST auth.uid()")
