"""Owner-local transport. Only synthetic identities. Never log HTTP or SQL."""
import contextlib
import json
import os
import re
import subprocess
from pathlib import Path
import uuid


def require(ok):
    if not ok:
        raise ValueError("contract mismatch")


def docker(*args, data=""):
    return subprocess.run(["docker", *args], input=data.encode(), stdout=subprocess.PIPE,
                          stderr=subprocess.DEVNULL, check=True, timeout=35).stdout.decode().strip()


class Session:
    def __init__(self, lab, credentials=None):
        self.lab = lab
        self.token = None
        self.credentials = credentials or dict(email=uuid.uuid4().hex+"@example.invalid",
                                               password=uuid.uuid4().hex+"Aa!2")
        if not credentials:
            self.request("signup", self.credentials, auth=True)
        result = self.request("token?grant_type=password", self.credentials, auth=True)
        self.token = result["access_token"]
        self.expected_id = str(uuid.UUID(result["user"]["id"]))
        require(self.auth_user_id() == self.expected_id)

    def request(self, path, body=None, auth=False, errors=(), reasons=None):
        host = self.lab.auth if auth else self.lab.rest
        headers = ["Content-Type: application/json"]
        if self.token:
            require(re.fullmatch(r"[A-Za-z0-9._-]+", self.token))
            headers.append("Authorization: Bearer "+self.token)
        config = "".join("header = "+json.dumps(h)+"\n" for h in headers)
        if body is not None:
            config += "data = "+json.dumps(json.dumps(body))+"\n"
        result = docker("exec", "-i", self.lab.container, "curl", "-q", "-s",
                        "--noproxy", "*", "--max-time", "20", "-w", "\\n%{http_code}",
                        "-K", "-", host+"/"+path, data=config)
        raw, status = result.rsplit("\n", 1)
        value = json.loads(raw)
        if 400 <= int(status) < 500 and value.get("code") in errors:
            if reasons is not None:
                require(value.get("message")==reasons.get(value["code"]) and bool(value.get("message")))
            return value["code"]
        require(200 <= int(status) < 300)
        return value

    def auth_user_id(self):
        return self.request("user", auth=True)["id"]

    def reservation(self, plan):
        return self.request("rpc/c33_reserved_output", {"p_plan_id":plan})

    def inventory(self, output):
        rows = self.request("inventory_items?id=eq."+str(uuid.UUID(output))+
                            "&select=id,owner_type,owner_id,item_id,card_payload")
        require(len(rows)==1)
        return rows[0]


class Lab:
    def __init__(self, smoke=False):
        self.container = "supabase_db_c33town" if smoke else os.environ.get("C33_SCRATCH","")
        self.db = "postgres" if smoke else "dndnext_schema_lab"
        self.socket = "/var/run/postgresql" if smoke else "/tmp"
        self.auth = "http://supabase_auth_c33town:9999" if smoke else "http://127.0.0.1:9999"
        self.rest = "http://supabase_rest_c33town:3000" if smoke else "http://127.0.0.1:3000"

    def sql(self, query):
        return docker("exec","-i",self.container,"psql","-XqAt","-v","ON_ERROR_STOP=1",
                      "-h",self.socket,"-U","postgres","-d",self.db,data=query)

    def require_isolated_originals(self):
        require(re.fullmatch("c33-town-[0-9a-f]{32}",self.container))
        info=json.loads(docker("container","inspect",self.container))[0]
        require(info["HostConfig"]["NetworkMode"]=="none" and not info["HostConfig"]["PortBindings"])
        require(any(m.get("Name")==self.container and m["RW"] for m in info["Mounts"]))
        require(self.sql("""select current_setting('listen_addresses')='' and
          current_setting('server_version_num')='170012' and
          to_regprocedure('private.complete_craft_plan_v1_impl(uuid,uuid)') is not null and
          to_regprocedure('private.complete_enchanting_craft_plan_v1_impl(uuid,uuid)') is not null and
          to_regprocedure('public.complete_craft_plan_v1(uuid,uuid)') is not null and
          to_regprocedure('town_lab.control(jsonb)') is not null and
          to_regprocedure('public.c33_reserved_output(uuid)') is not null and
          to_regprocedure('public.c33_collect_reserved(uuid)') is not null
          and not exists(select from auth.users)""")=="t")
        require(self.control("ready") is True)

    def control(self, action, **kw):
        payload=json.dumps(dict(action=action,**kw)).replace("'","''")
        return json.loads(self.sql("select town_lab.control('"+payload+"'::jsonb)"))

    def snapshot(self):
        result=self.sql(Path(__file__).with_name("snapshot.sql").read_text())
        require(bool(result))
        return result

    def synthetic_sessions(self):
        self.manager,self.owner,self.foreign=[Session(self) for _ in range(3)]
        self.reader=Session(self,self.owner.credentials)
        self.sessions=[self.manager,self.owner,self.foreign,self.reader]
        require(self.owner.token!=self.reader.token and len({s.expected_id for s in self.sessions})==3)
        self.control("actors",manager=self.manager.expected_id,owner=self.owner.expected_id,
                     foreign=self.foreign.expected_id)
        return self

    @contextlib.contextmanager
    def case(self,name):
        before=self.snapshot()
        try:
            yield Case(self,name,self.control("seed",case=name))
        finally:
            self.control("clear",case=name)
            require(self.snapshot()==before)

    def restore(self):
        self.control("restore")
        require(self.sql("select count(*) from auth.users")=="0")


class Case:
    def __init__(self,lab,name,terms):
        self.lab,self.name,self.terms=lab,name,terms
        self.plan,self.attempt=[str(uuid.UUID(terms[k])) for k in ("plan","attempt")]
        self.expected_denial=terms.get("denial")
        self.params={"p_plan_id":self.plan,"p_attempt_id":self.attempt}

    def state(self):
        return self.lab.control("observe",plan=self.plan)

    def complete(self):
        actor=self.lab.foreign if self.name=="wrong_actor" else self.lab.manager
        return actor.request("rpc/complete_craft_plan_v1",self.params,
                             errors=("42501","22023","P0001","23514","P3399"), reasons=self.terms["reasons"])
    retry=complete

    def collect(self,actor=None):
        return (actor or self.lab.owner).request("rpc/c33_collect_reserved",{"p_plan_id":self.plan},
                                                errors=("42501","P0001"))
    retry_collect=collect

    def foreign_collect(self):
        return self.collect(self.lab.foreign)

    def remote_collect(self):
        self.lab.control("presence",present=False)
        try:
            return self.collect()
        finally:
            self.lab.control("presence",present=True)


lab=Lab()
