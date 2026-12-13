# Sarpa Vasal from the visitor approach

14 December 2026 IST · Contemporary reconstruction · [Model](../src/sarpa.ts) · [Camera and clearance test](../scripts/study-sarpa.mjs)

The [Sarpa Vasal photograph](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/images/isha_sojourn/sarpavasal) changes where one can walk. Two deep rectangular passages flank a broad stone pier. The nearly black serpent relief occupies the pier from the cornice down into the crowd. Walking straight through the middle of the earlier arch would pass directly through this carving.

## Observation and uncertainty

- **Documented in the photograph.** The [retreat listing](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/isha_yoga_sojourn.html#L433-L439) describes a central support with a carved cobra. The image shows a pale stepped surround, red masonry edging, a projecting cove, a warm curved cap, a small rounded gold-coloured silhouette and palm stems beyond. The lower part of the carving is partly hidden. The two records come from one publisher. See [sojourn and sojourn-sarpa](../data/dating-sources.json) for credits, hashes and rights.
- **Inferred from geometry.** The photograph fits the vertical proportions of two bays about 4 m wide beneath a 6 m lintel if the lens is 1.60 m high. Linear dimensions share an unknown scale. [The campus plan](geo.md) places the gate at X 213.5 m and Z 145.5 m. Local +Z faces the approach at the adopted bearing 137.4°. A near-frontal camera would then look approximately northwest.
- **Illustrative.** A rounded elliptical roof in cross section, a plain rear, the depths of the mouldings, the hidden termination of the snake, the exact palm positions and the colour of unlit surfaces all remain interpretations. The exposed top of the small finial is better supported than its attachment. The rear beam and passage walls are visible in recession. The continuation of the central support to the back is a conservative assumption.
- **Unknown.** The exposure date, actual lens, road alignment and construction date remain open. The record of the photograph by 22 March 2026 establishes availability by that date. Earlier geometry stays unresolved. The optional study of hanging sprays and garlands reflects the photographed occasion only. The everyday view omits them. There are no reconstructed bystanders, vehicles, temporary signs or event claims.

The secondary [tour descriptions](https://github.com/sadhgurum/isha-tour/blob/8bebdcdd4e1d4c55d083ce67f398fefa4ab0f937/src/locales/en.json#L69-L71) mention stepped stone, red brick trim, terracotta and a black cobra. Their use of “arch” is consistent with the curved cap. The new source resolves the shape of the openings directly. The small road-side roofs in the [campus overview](../data/dhyanalinga-sources.json) are too ambiguous to identify a second camera on this gate. Searches of public GitHub records for Sarpavasal, Sarpa Vasal, Sarpa Vaasal, serpent gate, சர்ப்ப வாசல் and सर्प वासल with Isha variants yielded no second attributable exterior photograph. A different close-up of many small projecting serpents on a pale post cannot establish this carving. A dated view from the side or the campus looking out would be especially useful for the rear edge, the depth of the pier and the portal roof.

## Reconstruction and visual checks

[Front before](../renders/serpent-gate/front-before.jpg) · [Front after](../renders/serpent-gate/front.jpg) · [Photographed adornment study](../renders/serpent-gate/adorned.jpg)
[Side before](../renders/serpent-gate/side-before.jpg) · [Side after](../renders/serpent-gate/side.jpg) · [Carving under side light](../renders/serpent-gate/carving.jpg) · [Right passage](../renders/serpent-gate/walk.jpg) · [Campus view](../renders/serpent-gate/campus.jpg)

All linked local images are generated views. The two “before” frames use the gate from `a26948a`. The same camera, light, ground plane and renderer are used for each pair. The isolated comparisons use the project’s overcast sky at 10 am and December solar geometry. The carving, passage and campus views use morning sunlight. The clear ground and sky beyond the isolated model do not represent the rest of the campus. The campus view uses the actual viewer and its surrounding terrain, routes, planting and lens.

1. The old semicircular opening and stepped side walls put the dark hood in empty space. The first revision reconstructed the central pier, receding stone courses, mitred inner bands and curved cap. The front matched the two openings, but a stone box hid the outer scallops, the hood looked flat and the palm trunks were too thick.
2. Removing the intersecting box exposed the individual divisions in the cove. A second revision separated the polished dark scales, paler belly and chisel-marked ground. The incisions now run with the swept body. Thin stems and clusters of fronds replaced the first row of large palms. The digitally lit hood improved, but the ventral rings broke into jagged diagonals in the close view.
3. The final rings sweep across the curved surface with each whole row of vertices following a single U. The hood and neck carry a soft reflected component derived from the scene’s own hemispherical light. The material is an interpretation of rubbed dark stone. The relief uses original geometry, local mineral maps and a synthetic pattern of small scales. No source photograph is projected, embedded or republished.

The separation of carved silhouette, grooves and fine surface detail follows the distinction between broad shape and high-frequency normals in [Xavier Aure Calvet, Chatrapathi Akula and Kyle Hirani’s approach](https://github.com/XaviAure/photogrammetry-rti-blend/blob/0fbee42bf5ca82e30d079ef1ef7d05919d1653fa/README.md). The [Rupe Magna RTI work by Hüseyin Erdoğan](https://github.com/e-huseyin/rupemagnaviewer/blob/1ff57d76eae5875097182f2b2e20413acee85572/README.md) informed the side-light review. Only one credited Sarpa view was available. Reconstructing actual surface normals from multiple lights or triangulating the carving would require additional licensed images. See the [material survey](scan-survey.md) for capture and provenance details.

## Camera, metric sensitivity and parallax

The fit uses the 735 × 551 image, a centred pinhole lens and manually read points. The optimiser allows a small roll. The viewer holds the horizon level and uses rounded parameters. Position is (−0.095, 1.600, 12.348) m in gate coordinates, aim (−0.118, 4.167, 1.670) m, vertical field 52.175°, horizontal field about 66.30° at the reference aspect, horizon around row 411. The adopted front plane lies at z = 1.67 m. The cap extends forward of this plane.

| Assumed lens height | Single bay width | Front lintel | Overall width | Passage depth |
| ---: | ---: | ---: | ---: | ---: |
| 1.45 m | 3.63 m | 5.44 m | 12.74 m | 3.03 m |
| 1.60 m | 4.01 m | 6.00 m | 14.06 m | 3.34 m |
| 1.75 m | 4.39 m | 6.56 m | 15.38 m | 3.65 m |

Proportional rescaling of camera position and model preserves the projection. The rows demonstrate that ambiguity. Further variation in focal length or distortion changes depth as well. These are sensitivity examples and give no statistical confidence interval.

| Projection test at reference resolution | Value |
| --- | ---: |
| Twelve façade landmark residuals, RMS / maximum | 2.75 / 4.94 px |
| Seven approximate relief and centreline residuals, RMS / maximum | 2.03 / 2.94 px |
| Horizontal span at y = 4 m from front jamb to back jamb, left / right | 57.4 / 59.8 px |
| Same span after moving camera 1.90 m right and aiming at the same point | 69.6 / 40.9 px |

The residuals compare manually selected points against their idealised architectural coordinates in the same view used to construct them. The second camera is a parallax check on the model only. The left reveal gains 12.2 px and the right loses 18.9 px. A genuine independent-view error remains unavailable. The lateral camera also exposes more of the pier’s right flank and reveals how far the head projects.

In the final campus image, the rounded cap, dark serpent and two bays read from the expected position. The right opening still shows more open path and fewer slender trunks than the photograph. The virtual route remains clear there. The stone bands look more even and cleanly divided, the roof seam darker and the carved panel less sharply chiselled than in the source. The bright morning view has a warmer hood than the overcast photograph. Surveyed passage widths and a camera looking under the lintel from either side would help resolve the most consequential remaining geometry.

At a ray height of 1.64 m, the mesh gives a clear width between 4.0066 and 4.0087 m in six cross sections. Rays at x = ±3 and ±4 m pass between the piers. At x = 0 and ±6 m, the ray and walk checks both hit stone. A 19 cm lateral clearance is included in the collision model. The two [virtual routes](../data/routes.json) meet at the centre of the right-hand passage, local x = 3 m. That choice of passage is illustrative.

## Repeat the comparison

Run from the repository root after installing the project dependencies. The baseline command needs the source revision in Git history. Each browser run uses its own Vite cache and a temporary local server. Set `OUT=.cache/sarpa-review` to keep review images separate.

```sh
node scripts/study-sarpa.mjs --check
node scripts/study-sarpa.mjs --baseline
node scripts/study-sarpa.mjs
node scripts/study-sarpa.mjs --live
```

The check prints the two projection tests without launching a browser. The normal run loads the mesh, checks the seven longitudinal rays and six cross sections, then renders the five isolated views. The optional adorned assembly includes the sprays. The architecture uses a simplified shell at 89 m and the planting switches to a sparse cluster at 122 m. The distant pair totals 5,610 triangles.

### Reproduce the initial fit

Run the following block with NumPy and SciPy. The bottom corners of the rear portal and the hidden central foot carry less weight. The weak lens and beam priors regularise the estimate. The initial fit uses a temporary coordinate frame with z = 0 at the front. Add 1.67 m to the returned z coordinates for the centred model.

```python
import numpy as np
from scipy.optimize import least_squares
import math
obs=np.array([
 [129,186],[620,189],[90,501],[652,505],
 [181,246],[568,249],[181,489],[578,490],
 [327,188],[424,189],[327,499],[428,500],
 [27,80],[720,83],[60,118],[688,121],
])
def pts(p):
 cx,cy,d,ang,pit,rol,f,w,h,depth,hp,wp,he,r,wi=p
 return np.array([
 [-w,h,0],[w,h,0],[-w,0,0],[w,0,0],
 [-w,hp,-depth],[w,hp,-depth],[-w,0,-depth],[w,0,-depth],
 [-wp,h,.04],[wp,h,.04],[-wp,0,.04],[wp,0,.04],
 [-r,he,.5],[r,he,.5],[-wi,he-.62,.14],[wi,he-.62,.14]])
def cam(p):
 cx,cy,d,ang,pit,rol,f,*_=p
 T=np.array([cx,cy,d])
 forward=np.array([-math.sin(ang)*math.cos(pit),math.sin(pit),-math.cos(ang)*math.cos(pit)])
 right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right)
 up=np.cross(right,forward)
 A=np.array([right*math.cos(rol)+up*math.sin(rol),up*math.cos(rol)-right*math.sin(rol),forward])
 return T,A
def uv(p,pts):
 T,A=cam(p)
 X=(pts-T)@A.T
 return X[:,:2]/X[:,2:3]*np.array([p[6],-p[6]])+[367.5,275.5]
def xy(p,u,v,z=0):
 T,A=cam(p)
 U=(A.T @ np.array([(u-367.5)/p[6],(275.5-v)/p[6],1]))
 return T+(z-T[2])/U[2]*U
def err(p):
 cx,cy,d,ang,pit,rol,f,w,h,depth,hp,wp,he,r,wi=p
 mat=uv(p,pts(p))-obs
 return np.r_[ (mat*[1,1]/np.array([1,1,1.6,1.6,2,2,6,6,2,2,6,6,2,2,2,2])[:,None]).ravel(),(cy-1.60)*500, (f-595)/74,(hp-h)/.32 ]
p=least_squares(err,[.2,1.60,11,0,.2,.003,605,4.6,5.6,3,5.61,.85,7.6,6.5,5.9]).x
print(p, 'vertical field', 2*math.degrees(math.atan(275.5/p[6])), 'aim', xy(p,367.5,275.5))
```
