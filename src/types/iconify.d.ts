import * as React from "react";

declare global {
    namespace JSX {
        interface IntrinsicElements {
            "iconify-icon": React.DetailedHTMLProps<
                React.HTMLAttributes<HTMLElement> & {
                    icon?: string;
                    class?: string;
                    className?: string;
                    style?: any;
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

// Support for React 19's namespaced JSX if necessary
declare namespace React {
    namespace JSX {
        interface IntrinsicElements {
            "iconify-icon": any;
        }
    }
}
