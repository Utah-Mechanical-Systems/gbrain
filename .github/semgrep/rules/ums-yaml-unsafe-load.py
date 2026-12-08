import yaml

# ruleid: ums-yaml-unsafe-load
yaml.load(open("a"))
# ruleid: ums-yaml-unsafe-load
yaml.load(open("a"), Loader=yaml.Loader)
# ruleid: ums-yaml-unsafe-load
yaml.load(open("a"), yaml.Loader)
# ruleid: ums-yaml-unsafe-load
yaml.load(open("a"), Loader=yaml.UnsafeLoader)
# ruleid: ums-yaml-unsafe-load
yaml.unsafe_load(open("a"))
# ok: ums-yaml-unsafe-load
yaml.safe_load(open("a"))
# ok: ums-yaml-unsafe-load
yaml.load(open("a"), Loader=yaml.SafeLoader)
# ok: ums-yaml-unsafe-load
yaml.load(open("a"), yaml.CSafeLoader)


def rt(fh):
    from ruamel.yaml import YAML

    yaml = YAML(typ="rt")
    # ok: ums-yaml-unsafe-load
    return yaml.load(fh)


def other(fh):
    from ruamel.yaml import YAML

    y = YAML()
    y.width = 80
    # ruleid: ums-yaml-unsafe-load
    return yaml.load(fh)


def runtime_pick(stream, _UniqueLoader):
    # ok: ums-yaml-unsafe-load
    yaml.load(stream, Loader=getattr(yaml, "CSafeLoader", None) or yaml.SafeLoader)
    # ok: ums-yaml-unsafe-load
    yaml.load(stream, Loader=_UniqueLoader)
    # ruleid: ums-yaml-unsafe-load
    yaml.load(stream, Loader=yaml.FullLoader)
    # ruleid: ums-yaml-unsafe-load
    yaml.load(stream, Loader=yaml.CLoader)
