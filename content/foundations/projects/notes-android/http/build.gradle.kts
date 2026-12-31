plugins { application }
repositories { mavenCentral() }
dependencies {
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
}
application { mainClass.set("notes.Loopback") }
