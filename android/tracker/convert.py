"""Make the body tracker's two models for a box's AI chip (Rockchip RK3576), from the ones the app carries (0315).

  python convert.py <pose_landmarker_lite.task> <out folder>

Needs Python 3.11: rknn-toolkit2==2.5.0 tensorflow-cpu==2.14.0 tf2onnx==1.18.0 onnx==1.16.2 onnxsim==0.4.36 "setuptools<81"
Gives people.rknn (who is there: 1x3x224x224, -1..1) and points.rknn (33 points of one person: 1x3x256x256, 0..1). Both take RGB, channels first.
"""
import sys, tempfile, zipfile
from pathlib import Path
import flatbuffers, numpy as np, onnx, tensorflow as tf
from onnx.utils import extract_model
from onnxsim import simplify
from rknn.api import RKNN
from tensorflow.lite.python import schema_py_generated as S


def unpack(src, dst):
    """The first model's weights are stored sparse (DENSIFY), which converters can't read: write them out in full."""
    m = S.ModelT.InitFromObj(S.Model.GetRootAsModel(src.read_bytes(), 0)); g = m.subgraphs[0]
    code = lambda o: max(m.operatorCodes[o.opcodeIndex].builtinCode, m.operatorCodes[o.opcodeIndex].deprecatedBuiltinCode)
    kinds, keep = {0: np.float32, 1: np.float16, 9: np.int8}, []
    for o in g.operators:
        if code(o) != S.BuiltinOperator.DENSIFY: keep.append(o); continue
        s, d = g.tensors[o.inputs[0]], g.tensors[o.outputs[0]]
        sp, nd = s.sparsity, len(s.shape)
        val = np.frombuffer(bytes(bytearray(m.buffers[s.buffer].data)), kinds[s.type])
        order, blocks = list(sp.traversalOrder), [] if sp.blockMap is None else list(sp.blockMap)
        size = [sp.dimMetadata[nd + i].denseSize for i in range(len(blocks))]
        out = np.zeros(list(s.shape), val.dtype)
        def walk(level, at, idx):
            if level == len(order):
                c = [0] * nd
                for i, t in zip(idx, order):
                    if t < nd: c[t] += i * (size[blocks.index(t)] if t in blocks else 1)
                    else: c[blocks[t - nd]] += i
                out[tuple(c)] = val[at]; return
            q = sp.dimMetadata[level]
            if q.format == 0:
                for i in range(q.denseSize): walk(level + 1, at * q.denseSize + i, idx + [i])
            else:
                seg = q.arraySegments.values
                for k in range(seg[at], seg[at + 1]): walk(level + 1, k, idx + [int(q.arrayIndices.values[k])])
        walk(0, 0, [])
        b = S.BufferT(); b.data = np.frombuffer(out.tobytes(), np.uint8); m.buffers.append(b)
        s.buffer = d.buffer = len(m.buffers) - 1; d.type = s.type
    g.operators = keep
    for t in g.tensors: t.sparsity = None
    f = flatbuffers.Builder(1 << 24); f.Finish(m.Pack(f), b'TFL3'); dst.write_bytes(f.Output())


def to_onnx(src, dst, outputs):
    import tf2onnx.convert
    sys.argv = ['', '--tflite', str(src), '--output', str(dst), '--opset', '13', '--inputs-as-nchw', 'input_1']
    tf2onnx.convert.main()
    extract_model(str(dst), str(dst), ['input_1'], outputs)      # (points: not the cut-out picture or the 3D points, which nothing uses)
    onnx.save(simplify(onnx.load(dst))[0], dst)


task, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as t:
    t = Path(t); zipfile.ZipFile(task).extractall(t)
    unpack(t / 'pose_detector.tflite', t / 'people.tflite')
    (t / 'pose_landmarks_detector.tflite').rename(t / 'points.tflite')
    for name in ('people', 'points'):
        to_onnx(t / f'{name}.tflite', t / f'{name}.onnx', ['Identity', 'Identity_1'])
        r = RKNN(verbose=False)
        r.config(target_platform='rk3576', disable_rules=['fuse_pad_into_conv'])
        for step in (r.load_onnx(str(t / f'{name}.onnx')), r.build(do_quantization=False), r.export_rknn(str(out / f'{name}.rknn'))): assert step == 0, name
        print(name, (out / f'{name}.rknn').stat().st_size // 1024, 'KB')
