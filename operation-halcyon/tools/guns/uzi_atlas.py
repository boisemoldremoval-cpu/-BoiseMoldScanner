# texture set for the Uzi from its baked ambient-occlusion maps: colour, flat-ish normal, occlusion/roughness/metal
import sys, random
from PIL import Image, ImageFilter, ImageChops
d, o = sys.argv[1], sys.argv[2]; W = 1024
body = Image.open(d + '/body.png').convert('L').resize((W, W * 3 // 4), Image.LANCZOS)
mag = Image.open(d + '/mag.png').convert('L').resize((W // 4, W // 4), Image.LANCZOS)
ao = Image.new('L', (W, W), 200); ao.paste(body, (0, 0)); ao.paste(mag, (0, W * 3 // 4))
random.seed(7); nz = Image.effect_noise((W, W), 22).filter(ImageFilter.GaussianBlur(.6))
aoN = ImageChops.multiply(ao, Image.eval(nz, lambda v: 215 + v * 40 // 255))
base = (92, 94, 99)   # parkerised steel
c = Image.merge('RGB', [Image.eval(aoN, lambda v, b=b: int(b * (.3 + .7 * v / 255) * 1.0)) for b in base])
c.save(o + '/gun_uzi_c.webp', quality=88)
# normal: faint grain only (the baked shading already carries the form)
g = nz.filter(ImageFilter.GaussianBlur(1.2)); gx = ImageChops.subtract(g, g.transform(g.size, Image.AFFINE, (1, 0, 1, 0, 1, 0)), .25, 128)
gy = ImageChops.subtract(g, g.transform(g.size, Image.AFFINE, (1, 0, 0, 0, 1, 1)), .25, 128)
Image.merge('RGB', [gx, gy, Image.new('L', (W, W), 255)]).resize((512, 512)).save(o + '/gun_uzi_n.webp', quality=70)
rough = Image.eval(nz, lambda v: 150 + v * 50 // 255); metal = Image.eval(ao, lambda v: 200 if v > 40 else 120)
Image.merge('RGB', [ao, rough, metal]).save(o + '/gun_uzi_orm.webp', quality=85)
print('ok')
