"""Parametric meshes in the front elevation of 01, expressed in millimetres."""

from math import cos, sin, tau

import bpy
import numpy as np
from mathutils import Vector


def world(p):
    x, y, z = p
    return x * 0.001, -z * 0.001, (1492 - y) * 0.001


def linear(hexcode):
    rgb = [int(hexcode[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return Vector([(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in rgb])


def spline(rows, t):
    f = max(0, min(t, 1)) * (len(rows) - 1)
    i = min(int(f), len(rows) - 2)
    s = f - i
    a, b = rows[max(0, i - 1)], rows[i]
    c, d = rows[i + 1], rows[min(len(rows) - 1, i + 2)]
    return b + 0.5 * s * (c - a + s * (2 * a - 5 * b + 4 * c - d + s * (3 * (b - c) + d - a)))


class Surface:
    def __init__(self):
        self.points, self.faces, self.colors, self.uv = [], [], [], []

    def grid(self, n, m, sample, closed=True, reverse=False, uv=None):
        start = len(self.points)
        stride = n if closed else n + 1
        for j in range(m + 1):
            for i in range(stride):
                p, color = sample(i / n, j / m)
                self.points.append(world(p))
                self.colors.append((*color, 1.0))
                if i == n or j == m:
                    continue
                k = start + j * stride
                a, b = k + i, k + (i + 1) % stride
                f = (a, a + stride, b + stride, b)
                self.faces.append(f[::-1] if reverse else f)
                if uv:
                    coords = [uv(h / n, v / m) for h, v in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))]
                    self.uv.extend(coords[::-1] if reverse else coords)

    def sweep(self, rows, color, n=16, steps=32, guide=(0, 0, 1), uv=None, ridges=0, tilt=None):
        # Parallel transport prevents a sudden flip at the return of a curl.
        rows = np.asarray(rows, dtype=float)
        frames = []
        normal = Vector(guide)
        previous = None
        for j in range(steps + 1):
            t = j / steps
            p = spline(rows, t)
            tangent = Vector((spline(rows, t + 0.0002) - spline(rows, t - 0.0002))[:3]).normalized()
            if previous is not None:
                normal = previous.rotation_difference(tangent) @ normal
            side = tangent.cross(normal).normalized()
            normal = side.cross(tangent).normalized()
            previous = tangent
            w, h = side, normal
            if tilt:
                angle = tilt(t)
                w, h = side * cos(angle) + normal * sin(angle), normal * cos(angle) - side * sin(angle)
            frames.append((Vector(p[:3]), w * max(0.05, p[3]), h * max(0.05, p[-1])))

        def sample(u, v):
            p, x, z = frames[round(v * steps)]
            a = tau * u
            scallop = 1 + ridges * (cos(5 * a + 2 * v) + 0.4 * cos(8 * a - 3 * v))
            point = p + (x * sin(a) + z * cos(a)) * scallop
            return point, color(u, v) if callable(color) else color

        self.grid(n, steps, sample, uv=uv)

    def build(self, label, part, material, textile=False):
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.polygons.foreach_set("use_smooth", np.ones(len(self.faces), dtype=bool))
        attr = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
        attr.data.foreach_set("color", np.asarray(self.colors, dtype=np.float32).ravel())
        if self.uv:
            uv = mesh.uv_layers.new()
            uv.data.foreach_set("uv", np.asarray(self.uv, dtype=np.float32).ravel())
        if textile:
            pattern_uv(mesh)
        mesh.materials.append(material)
        mesh.update()
        obj = bpy.data.objects.new(label, mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = bpy.data.objects[part]
        return obj


def pattern_uv(mesh):
    # The grain stays upright on sleeves, back and pockets. A second
    # projection keeps the stitch size stable on horizontal surfaces.
    p = np.empty((len(mesh.vertices), 3), dtype=np.float32)
    mesh.vertices.foreach_get("co", p.ravel())
    n = np.empty((len(mesh.polygons), 3), dtype=np.float32)
    mesh.polygons.foreach_get("normal", n.ravel())
    count = np.empty(len(mesh.polygons), dtype=np.int32)
    mesh.polygons.foreach_get("loop_total", count)
    ids = np.empty(len(mesh.loops), dtype=np.int32)
    mesh.loops.foreach_get("vertex_index", ids)
    x, y, z = p[ids].T
    axis = np.repeat(np.abs(n).argmax(axis=1), count)
    coords = np.stack((np.where(axis == 0, y, x), np.where(axis == 2, y, z)), axis=1)
    attr = mesh.color_attributes.active_color
    point = attr.domain == "POINT"
    rgba = np.empty((len(attr.data), 4), dtype=np.float32)
    attr.data.foreach_get("color", rgba.ravel())
    red = rgba[ids, 0] if point else rgba[:, 0]
    # Higher thread count for the light undershirt and woven drawstrings.
    repeat = np.where(red > 0.45, 0.074, 0.151).astype(np.float32)
    mesh.uv_layers.new().data.foreach_set("uv", (coords / repeat[:, None]).ravel())
