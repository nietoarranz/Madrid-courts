# Sources and methodology

## Administrative boundaries

Madrid City Council, [current administrative boundaries](https://datos.madrid.es/dataset/900012-0-limites-administrativos-mapas), CC BY 4.0. The district, neighbourhood and municipal boundaries come from layers 2, 1 and 4 of the [public geographic service](https://services-eu1.arcgis.com/UrtTdLP2PYSxwtI6/arcgis/rest/services/L%C3%ADmites_administrativos_oficiales_del_Ayuntamiento_de_Madrid/FeatureServer), downloaded as GeoJSON in EPSG:4326. District areas use the service's Shape__Area field in square metres (ETRS89 / UTM 30N).

## Population

Madrid City Council, [population by district and neighbourhood on 1 January](https://datos.madrid.es/dataset/300557-0-poblacion-distrito-barrio), 2026, CC BY 4.0. District totals sum the figures for the 131 neighbourhoods. The original CSV is retained as poblacion.csv. Court counts represent the catalogue and are not adjusted for public access or capacity.

## Court geometry

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database Licence (ODbL). The local export is linked by OpenStreetMap identifier. Measurements use the projected polygon area, the side ratio of its minimum-area bounding rectangle and the bearing of its long axis relative to geographic north. Planar measurements use ETRS89 / UTM 30N. Points and degenerate polygons are excluded. Orientation is omitted when the side ratio is below 1.1. The mapped polygon area may differ from the playing surface. The source remains unchanged.

## Imagery and composites

Orthophotos are credited to Madrid City Council, the Community of Madrid and [PNOA / IGN](https://pnoa.ign.es/), according to the source of each image. The [Madrid City Council](https://geoportal.madrid.es/IDEAM_WBGEOPORTAL/dataset.iam?id=SPA_28079_SERVICIO_ORTOFOTO_2024_3_20_VC) and [Community of Madrid](https://geoportal.madrid.es/IDEAM_WBGEOPORTAL/dataset.iam?id=555821cd-9c3f-4043-87ed-2f3c002c2f22) source links are retained here for reference.

Composites use the existing oriented image frames and the projected OpenStreetMap polygon bounds. Edited frames, polygons without a stable axis and bounds extending outside the crop are excluded. Crops are rotated where necessary, resized to a common size for each sport and averaged in linear light. The output aspect ratio is based on the median ratio for that sport. Composites with fewer examples are less representative. Regenerate the images when the published catalogue changes.

## Catalogue and calculations

The collection counts visible catalogue records by capture number. Multi-sport courts are counted once under their first recorded sport. Catalogue links retain this classification. Colour categories use the recorded labels and show the mean RGB tone of their recorded colours.

Distances use the Haversine formula with an Earth radius of 6,371.0088 km, measured from 40.41694° N, 3.70353° W at Puerta del Sol. District and neighbourhood assignments use the official polygons, including their holes. Records without valid coordinates are excluded from geographical analyses.

## Chart references

The charts adapt [Lieflat Charts](https://github.com/larashero3-dotcom/lieflat-charts), including Lupi Basics F1 Rung Bars and F14 Rung Histogram, Lupi L3 Barcode Lollipop and L4 Arc Matrix. The local SVG and Canvas implementations use the PolyForm Noncommercial 1.0.0 licence, included in LIEFLAT-LICENSE.txt. Commercial use of the adaptations requires a commercial licence from the rights holder.

## Regenerating the data

From the project root:

```sh
node web/atlas-data/derive-geometry.cjs
python3 web/atlas-data/generate-composites.py
node web/atlas-data/build-browser-data.cjs
node --test web/atlas-data/test-atlas.cjs
```

Image generation requires Pillow and NumPy. Browser data is generated as classic scripts so it can also load from disk. The original geographical files are retained for inspection and regeneration.
