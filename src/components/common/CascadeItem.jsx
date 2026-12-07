import { motion } from "framer-motion";
import { cascadeItem } from "../nocturne-motion.tsx";

/** One cascade child: rows, group labels and section heads share the same item. */
export function CascadeItem({ children }) {
  return <motion.div variants={cascadeItem}>{children}</motion.div>;
}
