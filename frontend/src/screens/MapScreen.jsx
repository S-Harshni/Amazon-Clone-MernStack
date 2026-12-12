import { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import { GoogleMap, LoadScript, Marker, StandaloneSearchBox } from '@react-google-maps/api';
import { Store } from '../Store';
import { authHeader, getError } from '../utils';
import LoadingBox from '../components/LoadingBox';
import { EmptyState } from '../components/MessageBox';

const defaultLocation = { lat: 13.0827, lng: 80.2707 };
const libs = ['places'];

export default function MapScreen() {
  const { state, dispatch } = useContext(Store);
  const { userInfo } = state;
  const navigate = useNavigate();
  const [googleApiKey, setGoogleApiKey] = useState(null);
  const [center, setCenter] = useState(defaultLocation);
  const [location, setLocation] = useState(defaultLocation);
  const mapRef = useRef(null);
  const placeRef = useRef(null);

  useEffect(() => {
    axios
      .get('/api/keys/google', authHeader(userInfo))
      .then(({ data }) => setGoogleApiKey(data.key || ''))
      .catch((err) => {
        toast.error(getError(err));
        setGoogleApiKey('');
      });
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCenter(here);
        setLocation(here);
      });
    }
  }, [userInfo]);

  useEffect(() => {
    if (!googleApiKey) return undefined;
    dispatch({ type: 'SET_FULLBOX_ON' });
    return () => dispatch({ type: 'SET_FULLBOX_OFF' });
  }, [dispatch, googleApiKey]);

  if (googleApiKey === null) return <LoadingBox label="Loading map" />;
  if (!googleApiKey) {
    return (
      <EmptyState
        icon="pin"
        title="Map picker unavailable"
        action={
          <button type="button" className="btn btn-primary" onClick={() => navigate('/shipping')}>
            Back to shipping
          </button>
        }
      >
        This server has no GOOGLE_API_KEY configured, so the optional map pin is turned off. Your typed address is all
        we need.
      </EmptyState>
    );
  }

  const onConfirm = () => {
    const places = placeRef.current?.getPlaces() || [{}];
    const p = places[0] || {};
    dispatch({
      type: 'SAVE_SHIPPING_ADDRESS_MAP_LOCATION',
      payload: { lat: location.lat, lng: location.lng, address: p.formatted_address, name: p.name, vicinity: p.vicinity, googleAddressId: p.place_id },
    });
    toast.success('Location saved');
    navigate('/shipping');
  };

  return (
    <div className="map-page">
      <LoadScript libraries={libs} googleMapsApiKey={googleApiKey}>
        <GoogleMap
          mapContainerStyle={{ height: '100%', width: '100%' }}
          center={center}
          zoom={15}
          onLoad={(map) => {
            mapRef.current = map;
          }}
          onIdle={() => mapRef.current && setLocation({ lat: mapRef.current.center.lat(), lng: mapRef.current.center.lng() })}
        >
          <StandaloneSearchBox
            onLoad={(ref) => {
              placeRef.current = ref;
            }}
            onPlacesChanged={() => {
              const place = placeRef.current.getPlaces()?.[0]?.geometry?.location;
              if (place) {
                setCenter({ lat: place.lat(), lng: place.lng() });
                setLocation({ lat: place.lat(), lng: place.lng() });
              }
            }}
          >
            <div className="map-bar">
              <label htmlFor="map-search" className="sr-only">Search for your address</label>
              <input id="map-search" type="text" placeholder="Search for your address" />
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/shipping')}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={onConfirm}>
                Confirm
              </button>
            </div>
          </StandaloneSearchBox>
          <Marker position={location} />
        </GoogleMap>
      </LoadScript>
    </div>
  );
}
