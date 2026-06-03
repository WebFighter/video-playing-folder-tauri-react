import { useParams } from "react-router-dom";

export default function Player() {
  const { courseId } = useParams();
  return <div style={{ padding: 24, flex: 1 }}>Player - Course: {courseId}</div>;
}
