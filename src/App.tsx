import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Home } from "./screens/Home";
import { HostRemote } from "./screens/HostRemote";
import { PlayPhone } from "./screens/PlayPhone";
import { Roster } from "./screens/Roster";
import { TvLobby } from "./screens/TvLobby";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/tv" element={<TvLobby />} />
        <Route path="/play" element={<PlayPhone />} />
        <Route path="/host" element={<HostRemote />} />
        <Route path="/roster" element={<Roster />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
