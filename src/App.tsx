import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout/Layout";
import CourseLibrary from "./pages/CourseLibrary/CourseLibrary";
import Player from "./pages/Player/Player";
import Notes from "./pages/Notes/Notes";
import "./styles/global.css";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<CourseLibrary />} />
          <Route path="/play/:courseId" element={<Player />} />
          <Route path="/notes" element={<Notes />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
