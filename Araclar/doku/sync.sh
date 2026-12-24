# app3 -> Xcode project -> 24 MB parts in outputs
set -e; cd /home/claude/ios; rm -rf Web; mkdir Web; cp -rL /home/claude/app3/{index.html,js,data,fonts,img,chars,tx,web} Web/; rm -f Web/data/people.json; rm -f Web/js/*.bak
sed -i 's/CURRENT_PROJECT_VERSION = [0-9]*/CURRENT_PROJECT_VERSION = 3/; s/MARKETING_VERSION = [0-9.]*/MARKETING_VERSION = 2.1/' "3D Gezi.xcodeproj/project.pbxproj"
grep -q defersSystemGestures Gezi3D/GeziApp.swift || sed -i 's/                .persistentSystemOverlays(.hidden)/                .persistentSystemOverlays(.hidden)\n                .defersSystemGestures(on: .all)/' Gezi3D/GeziApp.swift
O=/mnt/user-data/outputs; mkdir -p $O; rm -f $O/gezi.part* "$O/3D Gezi.zip"; rm -f /tmp/gezi.zip; zip -q -1 -r /tmp/gezi.zip . ; md5sum /tmp/gezi.zip; split -b 24m -d /tmp/gezi.zip $O/gezi.part; ls -la $O | awk '{print $5,$9}'
