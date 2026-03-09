import React from "react";

declare global {
    namespace React {
        namespace JSX {
            interface IntrinsicElements {
                "iconify-icon": React.DetailedHTMLProps<
                    React.HTMLAttributes<HTMLElement> & {
                        icon?: string;
                        class?: string;
                        className?: string;
                        style?: React.CSSProperties | string;
                        width?: string | number;
                        height?: string | number;
                        rotate?: string | number;
                        flip?: string;
                        mode?: string;
                    },
                    HTMLElement
                >;
            }
        }
    }
}
