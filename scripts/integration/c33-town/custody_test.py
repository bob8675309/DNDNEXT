"""Synthetic only. Never bind synthetic location authority to a recovered schema."""
from isolated import services, Lab, Session, require, Path, time
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4
from threading import Barrier

lab=Lab()
with services(lab):
    require(lab.sql("select to_regclass('public.inventory_items') is null")=='t')
    lab.sql("""create table public.inventory_items(id uuid primary key,owner_type text,owner_id text,
             user_id uuid,is_equipped boolean);""")
    lab.sql(Path(__file__).with_name('custody.sql').read_text())
    lab.sql('create schema town_lab;')
    lab.sql(Path(__file__).with_name('control.sql').read_text())
    lab.sql('''do $$ begin
      if has_function_privilege('authenticated','town_lab.control(jsonb)','execute')
      or has_function_privilege('anon','town_lab.control(jsonb)','execute')
      then raise exception 'exposed'; end if; end $$;''')
    owner=Session(lab)
    reader=Session(lab,owner.credentials)
    foreign=Session(lab)
    plan,attempt,output,crafter,target=[str(uuid4()) for _ in range(5)]
    u=owner.expected_id
    lab.sql(f"""insert into public.inventory_items values('{output}','npc','{crafter}',null,false);
    insert into town_custody.receipt values('{plan}','{attempt}','{output}','{crafter}','npc','{target}','{u}','{target}',125);""")
    require(reader.reservation(plan)['output']==output and foreign.reservation(plan) is None)
    def collect(s):
        return s.request('rpc/c33_collect_reserved',{'p_plan_id':plan},errors=('42501','P3399'))
    require(collect(owner)=='42501')
    lab.sql("""do $$ begin
      begin delete from public.inventory_items; raise exception 'deleted reserved output';
      exception when insufficient_privilege then null; end;
      begin update public.inventory_items set is_equipped=true; raise exception 'equipped reserved output';
      exception when insufficient_privilege then null; end;
    end $$;""")
    lab.sql(f"""create function town_custody.lock_interaction(uuid,uuid,uuid,uuid) returns boolean
      language sql as $$select ($1,$2,$3,$4)=('{u}'::uuid,'{plan}'::uuid,'{target}'::uuid,'{crafter}'::uuid)$$;
    create function town_custody.fail() returns trigger language plpgsql as $$
    begin if new.owner_id='{target}' and exists(select from town_custody.transfer)
    then raise sqlstate 'P3399'; end if; return new; end $$;
    create trigger late after update on public.inventory_items for each row execute function town_custody.fail();""")
    require(collect(foreign)=='42501')
    before=lab.snapshot()
    require(collect(owner)=='P3399' and lab.snapshot()==before)
    lab.sql("drop trigger late on public.inventory_items")
    gate=Barrier(2)
    def race(s):
        gate.wait(timeout=10)
        return collect(s)
    with ThreadPoolExecutor(2) as pool:
        require(sorted(pool.map(race,[owner,reader]))==sorted([output,'already_collected']))
    require(collect(owner)=='already_collected' and reader.reservation(plan)['custodian']==target)
    require(lab.sql(f"select count(*)=1 and bool_and(id='{output}' and owner_id='{target}') from public.inventory_items")=='t')
print("PASS signed synthetic collection, isolation, late rollback, contention and replay")
