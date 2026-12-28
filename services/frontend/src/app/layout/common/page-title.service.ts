import { Injectable } from "@angular/core";
import { Title } from "@angular/platform-browser";
import { TranslateService } from "@ngx-translate/core";

@Injectable({
    providedIn: "root",
})
export class PageTitleService {
    constructor(
        private readonly title: Title,
        private readonly translate: TranslateService,
    ) { }

    setTranslatedTitle(
        titleKey: string,
        before: (string | undefined)[] = [],
        after: (string | undefined)[] = [],
    ): void {
        const translatedTitle = this.translate.instant(titleKey);
        this.title.setTitle(
            [...before, translatedTitle, ...after]
                .filter((part): part is string => !!part)
                .join(" - "),
        );
    }
}
