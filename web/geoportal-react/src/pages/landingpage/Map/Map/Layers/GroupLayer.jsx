import { useContext, useEffect } from "react";
import { MapViewerContext } from "src/contexts/MapViewerContext";
import { Group as LayerGroup } from "ol/layer";
import {
  ImageWMS as ImageWMSSource,
  ImageArcGISRest,
  Vector as VectorSource,
  TileArcGISRest,
} from "ol/source";
import {
  Image as ImageLayer,
  Vector as VectorLayer,
  Tile as TileLayer,
} from "ol/layer";
import { createXYZ } from "ol/tilegrid";
import { GeoJSON } from "ol/format";
import { tile as tileStrategy } from "ol/loadingstrategy";
import EsriJSON from "ol/format/EsriJSON";
import XYZ from "ol/source/XYZ";
import OLTileLayer from "ol/layer/Tile";
import { fromLonLat } from "ol/proj";

const GroupLayer = ({
  zIndex = 0,
  mapLayer,
  identifierDelete,
  setIdentifierDelete,
  identifierZoom,
  setIdentifierZoom,
}) => {
  const { map } = useContext(MapViewerContext);

  async function fetchExtentFromWMS(wmsUrl, layerName) {
    const url = `${wmsUrl}?service=WMS&request=GetCapabilities`;
    
    const plainLayerName = layerName.includes(":") ? layerName.split(":")[1] : layerName;
    console.log("plainLayerName",plainLayerName);
    try {
      const response = await fetch(url);
      const text = await response.text();
      const parser = new DOMParser();
      const xml = parser.parseFromString(text, "text/xml");
  
      const layers = xml.getElementsByTagName("Layer");
  
      for (let i = 0; i < layers.length; i++) {
        const nameEl = layers[i].getElementsByTagName("Name")[0];
        const currentLayerName = nameEl?.textContent;
  
        if (currentLayerName === plainLayerName || currentLayerName === layerName) {
          const bbox = layers[i].getElementsByTagName("EX_GeographicBoundingBox")[0];
          if (bbox) {
            const west = parseFloat(bbox.getElementsByTagName("westBoundLongitude")[0].textContent);
            const south = parseFloat(bbox.getElementsByTagName("southBoundLatitude")[0].textContent);
            const east = parseFloat(bbox.getElementsByTagName("eastBoundLongitude")[0].textContent);
            const north = parseFloat(bbox.getElementsByTagName("northBoundLatitude")[0].textContent);
  
            const [minX, minY] = fromLonLat([west, south]);
            const [maxX, maxY] = fromLonLat([east, north]);
  
            return [minX, minY, maxX, maxY];
          }
        }
      }
  
      console.warn("Layer tidak ditemukan dalam GetCapabilities:", layerName);
    } catch (err) {
      console.error(" Gagal fetch GetCapabilities:", err);
    }
  
    return null;
  }  

  useEffect(() => {
    if (!map) return;

    let layerGroup = new LayerGroup({
      zIndex: zIndex,
    });

    map.addLayer(layerGroup);
    /*
        var wmsSource = new ImageWMSSource({
            //Config.proxy_domain + 
            url: 'http://geoportal.palembang.go.id/geoserver/wms',
            params: { 'LAYERS': 'Dukcapil-PLG:jumlah_penduduk_pekerjaan_kec_ar_167120200831044858' },
            ratio: 1,
            serverType: 'geoserver',
            crossOrigin: 'anonymous'
        });
        var wmsLayer = new ImageLayer({
            source: wmsSource
        })
        wmsLayer.set('id', 'id')
        wmsLayer.set('title', 'title')

        
        //console.log(map.getLayerGroup())
        //var group = map.getLayerGroup()

        //var layers = peta.getLayers().getArray();
        //var group = layers[i_group].getLayers().getArray()
        //console.log(layers)
        //group.push(wmsLayer)
        //console.log(layers)
        layerGroup.getLayers().array_.push(wmsLayer)


        var esriSource = new ImageArcGISRest({
            //Config.proxy_domain + 
            ratio: 1,
            params: {},
            url: 'https://geoservices.big.go.id/rbi/rest/services/HIDROGRAFI/Danau_50K/MapServer',
        });
        var esriLayer = new ImageLayer({
            source: esriSource
        })
        esriLayer.set('id', 'id2')
        esriLayer.set('title', 'title2')
        layerGroup.getLayers().array_.push(esriLayer)
        */
    //ImageArcGISRest

    return () => {
      if (map) {
        map.removeLayer(layerGroup);
      }
    };
  }, [map]);

  useEffect(() => {
    if (!map) return;

    if (mapLayer.length > 0) {
      console.log(mapLayer);
      //console.log(props.mapLayer[props.mapLayer.length - 1])
      //var row = props.mapLayer[props.mapLayer.length - 1]
      //console.log(row)
      //console.log(row.layer)
      //
      var layers = map.getLayers().getArray();
      var idx = 0;
      layers.forEach(function (l, i) {
        //console.log(l)
        if (l instanceof LayerGroup) {
          //console.log(i);
          idx = i;
        }
      });
      console.log(idx);
      var group = layers[idx];
      //console.log(group);
      //ap.getView().setZoom(map.getView().getZoom() + 0.0001);
      mapLayer.forEach(function (l, y) {
        console.log(l);

        var check = false;
        
        // Safe iteration with null checks
        const groupLayers = group.getLayers().getArray();
        for (let i = 0; i < groupLayers.length; i++) {
          const layer = groupLayers[i];
          if (layer && typeof layer.get === 'function' && layer.get("id") === l.id) {
            layer.setVisible(l.visible);
            layer.setOpacity(parseFloat(l.opacity));
            check = true;
            break;
          }
        }
        
        if (!check) {
          console.log("belum ada");
          if (l.tipe === "wms") {
            console.log(l);
            if (l.server === "geoserver") {
              var wmsSource = new ImageWMSSource({
                url: l.url,
                params: { LAYERS: l.layer },
                ratio: 1,
                serverType: l.server,
                crossOrigin: "anonymous",
              });
              var wmsLayer = new ImageLayer({
                source: wmsSource,
              });
              wmsLayer.set("id", l.id);
              wmsLayer.set("title", l.title);

              if (l.extent && Array.isArray(l.extent) && l.extent.length === 4) {
                wmsLayer.setExtent(l.extent);
              }

              group.getLayers().push(wmsLayer);
              map.render();
            } else {
              var esriSource = new ImageArcGISRest({
                ratio: 1,
                params: {},
                url: l.url,
              });
              var esriLayer = new ImageLayer({
                source: esriSource,
              });
              esriLayer.set("id", l.id);
              esriLayer.set("title", l.title);
              console.log(esriLayer);
              
              group.getLayers().push(esriLayer);
              map.render();
              //esriLayer.getSource().refresh();
              //map.getView().setZoom(map.getView().getZoom() + 1);
              //map.getView().setZoom(map.getView().getZoom() - 1);
              //map.updateSize();
            }
          }
        } else {
          console.log("sudah ada");
          map.render();
        }
      });
      //map.getView().setZoom(map.getView().getZoom() + 1);
      //map.getView().setZoom(map.getView().getZoom() - 1);
      //map.updateSize();
    }
  }, [mapLayer]);

  useEffect(() => {
    if (!map || !identifierDelete) return;
    //alert(props.showBbox)

    try {
      var layers = map.getLayers().getArray();
      //console.log(layers);
      //console.log(layers[5])
      var idx = 0;
      layers.forEach(function (l, i) {
        //console.log(l)
        if (l instanceof LayerGroup) {
          //console.log(i)
          idx = i;
        }
      });
      var group = layers[idx];

      if (group && group.getLayers) {
        const groupLayers = group.getLayers().getArray();
        
        // Safe iteration with index tracking for removal
        for (let i = groupLayers.length - 1; i >= 0; i--) {
          const layer = groupLayers[i];
          if (layer && typeof layer.get === 'function') {
            const layerId = layer.get("id");
            console.log("🗑️ Cek layer index", i, "ID:", layerId);
          
            if (layerId === identifierDelete) {
              console.log("✅ Menghapus layer:", layerId);
              group.getLayers().removeAt(i); // Use removeAt instead of array manipulation
              setIdentifierDelete("");
              break;
            }
          }
        }
      }
      
      map.render();
      //map.getView().setZoom(map.getView().getZoom() + 1);
      //map.getView().setZoom(map.getView().getZoom() - 1);
      //map.updateSize();

      //if (candidate) {
      //map.removeLayer(candidate)
      //group.getLayers().array_.pop(candidate)
      //}
    } catch (error) {
      console.error("Error deleting layer:", error);
      setIdentifierDelete("");
    }
  }, [identifierDelete]);

  useEffect(() => {
    if (!map || !identifierZoom) return;
    //alert(props.showBbox)

    try {
      var layers = map.getLayers().getArray();
      //console.log(layers);
      //console.log(layers[5])
      var idx = 0;
      layers.forEach(function (l, i) {
        if (l instanceof LayerGroup) {
          idx = i;
        }
      });
      var group = layers[idx];

      if (group && group.getLayers) {
        const groupLayers = group.getLayers().getArray();
        
        // Safe iteration with proper null checks
        for (let i = 0; i < groupLayers.length; i++) {
          const layer = groupLayers[i];
          
          // Check if layer exists and has required methods
          if (layer && typeof layer.get === 'function' && typeof layer.getKeys === 'function') {
            if (layer.getKeys().includes("id")) {
              console.log("Checking layer ID:", layer.get("id"));
              
              if (layer.get("id") === identifierZoom) {
                console.log("Found layer for zoom:", identifierZoom);
                
                const extent = layer.getExtent?.();
              
                if (extent && extent.length === 4 && extent.every(isFinite)) {
                  map.getView().fit(extent, {
                    padding: [20, 20, 20, 20],
                    duration: 1000,
                  });
                  setIdentifierZoom("");
                } else {
                  // Fallback: try to get extent from GetCapabilities
                  const source = layer.getSource();
                  if (source && typeof source.getParams === 'function' && typeof source.getUrl === 'function') {
                    const layerName = source.getParams().LAYERS;
                    const wmsUrl = source.getUrl?.() || source.getUrls?.()[0];
                    console.log("wmsUrl:", wmsUrl);
                    console.log("layerName:", layerName);
                    
                    if (wmsUrl && layerName) {
                      fetchExtentFromWMS(wmsUrl, layerName).then((capExtent) => {
                        console.log("capExtent", capExtent);
                        if (capExtent) {
                          map.getView().fit(capExtent, {
                            padding: [20, 20, 20, 20],
                            duration: 1000,
                          });
                        } else {
                          //alert("Extent tidak tersedia untuk layer ini.");
                          console.warn("Extent tidak tersedia untuk layer ini.");
                        }
                        setIdentifierZoom("");
                      });
                    } else {
                      //alert("URL WMS atau LAYERS tidak tersedia.");
                      console.warn("Extent tidak tersedia untuk layer ini.");
                      setIdentifierZoom("");
                    }
                  } else {
                    console.warn("Source tidak memiliki method yang diperlukan");
                    setIdentifierZoom("");
                  }
                }
                break; // Exit loop after finding the layer
              }
            }
          }
        }
      }
      
      map.render();
      //map.getView().setZoom(map.getView().getZoom() + 1);
      //map.getView().setZoom(map.getView().getZoom() - 1);
      //map.updateSize();

      //if (candidate) {
      //map.removeLayer(candidate)
      //group.getLayers().array_.pop(candidate)
      //}
    } catch (error) {
      console.error("Error zooming to layer:", error);
      setIdentifierZoom("");
    }
  }, [identifierZoom]);

  /*
    useEffect(() => {
        if (!map) return;
        let layers = map.getLayers().getArray()
        layers[0].setSource(getBasemap());
    }, [basemap]);
    */
  return null;
};

export default GroupLayer;