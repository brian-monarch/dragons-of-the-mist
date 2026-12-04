# Lets other import scripts reuse import.py's background cut-out (import.py is not a valid module name).
import importlib.util, os
_spec = importlib.util.spec_from_file_location('art_import', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'import.py'))
_mod = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_mod)
cut_out = _mod.cut_out
