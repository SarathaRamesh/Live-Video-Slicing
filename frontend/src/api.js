import axios from "axios";

const API = "http://localhost:5001";

export const startRecording = () => axios.post(`${API}/start`);
export const stopRecording = () => axios.post(`${API}/stop`);
export const sliceVideo = () =>
  axios.post(`${API}/slice`, {
    start: "00:00:10",
    duration: "00:00:30"
  });

export const getVideos = () => axios.get(`${API}/videos`);


