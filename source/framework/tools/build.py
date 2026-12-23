"""Builds SoccerFramework.rbxlx (open it in Roblox Studio) and sourcemap.json (for the type checker)."""
import json, os
from xml.sax.saxutils import escape
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); n = 0
def node(cls, name, kids=(), src=None, path=None): return dict(cls=cls, name=name, kids=list(kids), src=src, path=path)
def kind(f):
    for end, cls in ((".server.luau", "Script"), (".client.luau", "LocalScript"), (".luau", "ModuleScript")):
        if f.endswith(end): return f[:-len(end)], cls
def load(path, name):
    kids, me = [], None
    for f in sorted(os.listdir(path)):
        p = os.path.join(path, f)
        if os.path.isdir(p): kids.append(load(p, f)); continue
        k, cls = kind(f); x = node(cls, k, src=open(p).read(), path=os.path.relpath(p, ROOT))
        if k == "init": me = x
        else: kids.append(x)
    if me: me["name"], me["kids"] = name, kids; return me
    return node("Folder", name, kids)
def service(cls, name=None, extra=()): x = load(os.path.join(ROOT, "src", cls), cls); x["cls"] = cls; x["kids"] += extra; return x
remotes = node("Folder", "Remotes", [node("RemoteEvent", "Action"), node("RemoteEvent", "Message"), node("RemoteEvent", "Command"), node("UnreliableRemoteEvent", "BallState")])
tree = [node("Workspace", "Workspace"), service("ReplicatedStorage", extra=[remotes]), service("ServerScriptService"), node("ServerStorage", "ServerStorage"), node("StarterPlayer", "StarterPlayer", [service("StarterPlayerScripts")]), node("Teams", "Teams"), node("Lighting", "Lighting")]
def xml(x):
    global n; n += 1; src = f'<ProtectedString name="Source">{escape(x["src"])}</ProtectedString>' if x["src"] is not None else ""
    return f'<Item class="{x["cls"]}" referent="R{n}"><Properties><string name="Name">{x["name"]}</string>{src}</Properties>{"".join(map(xml, x["kids"]))}</Item>\n'
def smap(x): return dict(name=x["name"], className=x["cls"], children=[smap(k) for k in x["kids"]], **({"filePaths": [x["path"]]} if x["path"] else {}))
open(os.path.join(ROOT, "SoccerFramework.rbxlx"), "w").write('<roblox version="4">\n' + "".join(map(xml, tree)) + "</roblox>\n")
json.dump(dict(name="SoccerFramework", className="DataModel", children=[smap(x) for x in tree]), open(os.path.join(ROOT, "sourcemap.json"), "w"))
