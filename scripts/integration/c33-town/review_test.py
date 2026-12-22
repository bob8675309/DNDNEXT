"""Packet mechanics only. No database, private definitions or services."""
from pathlib import Path
import json
import tempfile
from unittest.mock import patch
import unittest
import prepare_review as review


class Packet(unittest.TestCase):
    def test_local_only(self):
        name='c33-town-'+'a'*32
        info={'HostConfig':{'NetworkMode':'none','PortBindings':{}},
              'Mounts':[{'Name':name,'RW':True}]}
        records='\n'.join(json.dumps({'definition':str(n)}) for n in range(3))
        with tempfile.TemporaryDirectory() as tmp, patch.object(review.lab,'container',name), \
                patch.object(review,'docker') as docker, patch.object(review.lab,'sql') as sql:
            root=Path(tmp)/'review'
            # Model an untracked workstation temp directory despite sandbox ancestor markers.
            exists=Path.exists
            mask=patch.object(Path,"exists",lambda p: False if p.name==".git" and p.parent in root.parent.parents else exists(p))
            mask.start()
            self.addCleanup(mask.stop)
            docker.return_value=json.dumps([info])
            sql.side_effect=['t',records]
            review.prepare(root)
            self.assertIn('begin read only;',sql.call_args.args[0])
            self.assertIn('UNREVIEWED',(root/'candidate.sql').read_text())
            self.assertEqual(len(json.loads((root/'ORIGINALS.local.txt').read_text())),3)
            with self.assertRaises(ValueError):
                review.prepare(root)
            info['HostConfig']['NetworkMode']='bridge'
            docker.return_value=json.dumps([info])
            with self.assertRaises(ValueError):
                review.prepare(root.parent/'networked')
            self.assertEqual(sql.call_count,2)
            (root.parent/'.git').mkdir()
            with self.assertRaises(ValueError):
                review.prepare(root.parent/'tracked')
            self.assertEqual(docker.call_count,2)


if __name__=='__main__':
    unittest.main()
