package notes;

import java.io.IOException;
import java.lang.annotation.Annotation;
import java.lang.reflect.Type;
import okhttp3.ResponseBody;
import retrofit2.Call;
import retrofit2.Converter;
import retrofit2.Retrofit;
import retrofit2.http.GET;
import retrofit2.http.Path;

interface NotesApi {
    record Item(int number) {}

    @GET("notes/{id}")
    Call<Item> get(@Path("id") int id);

    // One tiny format, e.g. "note 7". This is a converter, not a JSON parser.
    final class Items extends Converter.Factory {
        @Override public Converter<ResponseBody, ?> responseBodyConverter(
                Type type, Annotation[] annotations, Retrofit retrofit) {
            if (type != Item.class) return null;
            return body -> {
                try (body) {
                    String line = body.string();
                    if (!line.matches("note [0-9]{1,5}")) {
                        throw new IOException("invalid note format");
                    }
                    return new Item(Integer.parseInt(line.substring(5)));
                }
            };
        }
    }
}
