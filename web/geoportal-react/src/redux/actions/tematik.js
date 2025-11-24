import {
  CREATE_TEMATIK_SUCCESS,
  CREATE_TEMATIK_FAIL,
  RETRIEVE_TEMATIK_SUCCESS,
  RETRIEVE_TEMATIK_FAIL,
  UPDATE_TEMATIK_SUCCESS,
  UPDATE_TEMATIK_FAIL,
  DELETE_TEMATIK_SUCCESS,
  DELETE_TEMATIK_FAIL,
  CLEAR_TEMATIK_STATE,
  SET_MESSAGE,
} from "./types";

import Service from "src/services/tematik.service";
import EventBus from "src/utils/EventBus";

// Clear state action
export const clearTematikState = () => (dispatch) => {
  dispatch({
    type: CLEAR_TEMATIK_STATE,
  });
};

export const retrieve = () => async (dispatch) => {
  try {
    // Clear state first
    dispatch(clearTematikState());
    
    const res = await Service.getAll();

    dispatch({
      type: RETRIEVE_TEMATIK_SUCCESS,
      payload: res.data,
    });
  } catch (err) {
    if (err.response && err.response.status === 401) {
      EventBus.dispatch("logout");
    }
    console.log(err);
  }
};

export const retrieveByKategori = (uuid) => async (dispatch) => {
  try {
    // Clear state first
    dispatch(clearTematikState());
    
    const res = await Service.getAllByKategori(uuid);

    dispatch({
      type: RETRIEVE_TEMATIK_SUCCESS,
      payload: res.data,
    });
  } catch (err) {
    if (err.response && err.response.status === 401) {
      EventBus.dispatch("logout");
    }
    console.log(err);
  }
};

export const retrieveAllUser = (uuid) => async (dispatch) => {
  try {
    // Clear state first to prevent showing admin data
    dispatch(clearTematikState());
    
    const res = await Service.getAllUser(uuid);
    dispatch({
      type: RETRIEVE_TEMATIK_SUCCESS,
      payload: res.data,
    });
  } catch (err) {
    if (err.response && err.response.status === 401) {
      EventBus.dispatch("logout");
    }
    console.log(err);
  }
};

export const retrieveTematikProdusen = (uuid) => async (dispatch) => {
  try {
    // Clear state first
    dispatch(clearTematikState());
    
    const res = await Service.getAllProdusen(uuid);

    dispatch({
      type: RETRIEVE_TEMATIK_SUCCESS,
      payload: res.data,
    });
  } catch (err) {
    if (err.response && err.response.status === 401) {
      EventBus.dispatch("logout");
    }
    console.log(err);
  }
};

export const create = (name, produsen, is_series) => async (dispatch) => {
  try {
    const res = await Service.create({
      name,
      produsen,
      is_series,
    });

    dispatch({
      type: CREATE_TEMATIK_SUCCESS,
      payload: res.data,
    });

    return Promise.resolve(res.data);
  } catch (err) {
    if (err.response && err.response.status === 401) {
      EventBus.dispatch("logout");
    }
    return Promise.reject(err);
  }
};

export const update = (uuid, data) => async (dispatch) => {
  try {
    const res = await Service.update(uuid, data);

    dispatch({
      type: UPDATE_TEMATIK_SUCCESS,
      payload: data,
    });

    return Promise.resolve(res.data);
  } catch (err) {
    if (err.response && err.response.status === 401) {
      EventBus.dispatch("logout");
    }
    return Promise.reject(err);
  }
};

export const remove = (uuid) => async (dispatch) => {
  try {
    await Service.remove(uuid);

    dispatch({
      type: DELETE_TEMATIK_SUCCESS,
      payload: { uuid },
    });
  } catch (err) {
    if (err.response && err.response.status === 401) {
      EventBus.dispatch("logout");
    }
    console.log(err);
  }
};